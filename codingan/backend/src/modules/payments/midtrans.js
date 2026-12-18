const crypto = require('node:crypto');
const env = require('../../config/env');
const { HttpError } = require('../../lib/http');

const live = env.MIDTRANS_IS_PRODUCTION === 'true';
const SNAP_URL = `https://app.${live ? '' : 'sandbox.'}midtrans.com/snap/v1/transactions`;
const API_URL = `https://api.${live ? '' : 'sandbox.'}midtrans.com/v2`;

const headers = () => ({
  Accept: 'application/json',
  'Content-Type': 'application/json',
  Authorization: `Basic ${Buffer.from(`${env.MIDTRANS_SERVER_KEY}:`).toString('base64')}`,
});

async function createSnapToken({ orderId, amount, user }) {
  const response = await fetch(SNAP_URL, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      transaction_details: { order_id: orderId, gross_amount: amount },
      customer_details: { first_name: user.name, email: user.email },
      expiry: { unit: 'minutes', duration: env.ORDER_HOLD_MINUTES },
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new HttpError(502, 'Gerbang pembayaran menolak permintaan. Coba lagi.');
  return (await response.json()).token;
}

async function fetchStatus(orderId) {
  const response = await fetch(`${API_URL}/${encodeURIComponent(orderId)}/status`, {
    headers: headers(),
    signal: AbortSignal.timeout(10_000),
  });
  return response.json();
}

function validSignature({ order_id, status_code, gross_amount, signature_key }) {
  const expected = crypto
    .createHash('sha512')
    .update(`${order_id}${status_code}${gross_amount}${env.MIDTRANS_SERVER_KEY}`)
    .digest('hex');
  return typeof signature_key === 'string' && signature_key === expected;
}

module.exports = { createSnapToken, fetchStatus, validSignature };
