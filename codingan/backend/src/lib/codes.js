/**
 * Kode QR berumur pendek.
 *
 * Tiket : ST1.<ticketId>.<window>.<tanda tangan>   berganti tiap 30 detik, bisa diverifikasi offline
 *                                                  oleh perangkat gate yang menyimpan secret tiket.
 * Bayar : SP1.<walletId>.<exp>.<nonce>.<tanda tangan>   berlaku 90 detik dan sekali pakai.
 */
const crypto = require('node:crypto');
const env = require('../config/env');

const TICKET_WINDOW_MS = 30_000;
const PAY_CODE_TTL_S = 90;

const hmac = (key, message) => crypto.createHmac('sha256', key).update(message).digest('hex').slice(0, 24);
const safeEqual = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const newSecret = () => crypto.randomBytes(32).toString('hex');
const randomCode = (prefix) => `${prefix}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
const windowAt = (time) => Math.floor(time / TICKET_WINDOW_MS);

function ticketCode(ticket, now = Date.now()) {
  const window = windowAt(now);
  const signature = hmac(ticket.secret, `${ticket.id}:${window}`);
  return {
    code: `ST1.${ticket.id}.${window}.${signature}`,
    expiresAt: new Date((window + 1) * TICKET_WINDOW_MS),
  };
}

function parseTicketCode(code) {
  const [prefix, ticketId, window, signature, extra] = String(code).split('.');
  if (prefix !== 'ST1' || !ticketId || !/^\d+$/.test(window || '') || !signature || extra !== undefined) return null;
  return { ticketId, window: Number(window), signature };
}

/** Mengembalikan 'ok', 'invalid' (tanda tangan salah), atau 'expired' (screenshot lama). */
function checkTicketCode(parsed, secret, at = Date.now()) {
  if (!safeEqual(parsed.signature, hmac(secret, `${parsed.ticketId}:${parsed.window}`))) return 'invalid';
  return Math.abs(windowAt(at) - parsed.window) <= 1 ? 'ok' : 'expired';
}

const payKey = () => `pay:${env.JWT_SECRET}`;

function payCode(walletId, now = Date.now()) {
  const exp = Math.floor(now / 1000) + PAY_CODE_TTL_S;
  const nonce = crypto.randomBytes(8).toString('hex');
  const signature = hmac(payKey(), `${walletId}:${exp}:${nonce}`);
  return { code: `SP1.${walletId}.${exp}.${nonce}.${signature}`, expiresAt: new Date(exp * 1000) };
}

function readPayCode(code, now = Date.now()) {
  const [prefix, walletId, exp, nonce, signature, extra] = String(code).split('.');
  if (prefix !== 'SP1' || !signature || extra !== undefined) return null;
  if (!safeEqual(signature, hmac(payKey(), `${walletId}:${exp}:${nonce}`))) return null;
  if (Number(exp) * 1000 < now) return null;
  return { walletId, nonce };
}

module.exports = { ticketCode, parseTicketCode, checkTicketCode, payCode, readPayCode, newSecret, randomCode };
