const midtransClient = require('midtrans-client');

const env = (name) => (process.env[name] || '').trim();
const serverKey = env('MIDTRANS_SERVER_KEY');
const clientKey = env('MIDTRANS_CLIENT_KEY');
const isProduction = env('MIDTRANS_IS_PRODUCTION') === 'true';

const looksReal = (key, kind) =>
  new RegExp(`^(SB-)?Mid-${kind}-[\\w.~-]{8,}$`).test(key) && !/YOUR|PLACEHOLDER|x{4,}/i.test(key);

/** Midtrans asli dipakai begitu kedua kunci terisi. PAYMENT_MODE=simulasi mematikannya. */
const isMidtransActive = () =>
  env('PAYMENT_MODE') !== 'simulasi' && looksReal(serverKey, 'server') && looksReal(clientKey, 'client');

const publicConfig = () => ({
  mode: isMidtransActive() ? 'midtrans' : 'simulasi',
  clientKey: isMidtransActive() ? clientKey : null,
  isProduction,
});

// ── Midtrans Snap Client ──
const snap = new midtransClient.Snap({ isProduction, serverKey, clientKey });

// ── Midtrans Core API Client (for status check & refund) ──
const coreApi = new midtransClient.CoreApi({ isProduction, serverKey, clientKey });

// Jangan biarkan halaman menunggu tanpa batas kalau internet bermasalah.
for (const client of [snap, coreApi]) client.httpClient.http_client.defaults.timeout = 15000;

/** Pesan error Midtrans yang bisa ditindaklanjuti. */
const explainMidtransError = (error) => {
  const code = String(error.httpStatusCode || '');
  if (code === '401') return 'Kunci Midtrans ditolak. Periksa Server Key dan Client Key (Sandbox) lewat: npm run midtrans';
  if (!code) return 'Server Midtrans tidak bisa dihubungi. Periksa koneksi internet.';
  const detail = error.ApiResponse?.error_messages?.join(', ') || error.ApiResponse?.status_message;
  return `Midtrans menolak permintaan (${code})${detail ? `: ${detail}` : ''}.`;
};

/**
 * Create Midtrans Snap Transaction Token
 * @param {Object} params
 * @param {string} params.orderId - Unique order/transaction reference ID
 * @param {number} params.grossAmount - Total amount in IDR
 * @param {Object} params.customer - { name, email, phone }
 * @param {Array} params.items - [{ id, name, price, quantity }]
 * @param {string} params.eventName - For custom display
 * @returns {Promise<{token: string, redirect_url: string}>}
 */
async function createSnapTransaction({ orderId, grossAmount, customer, items, eventName, minutes = 15, returnPath = '/my-tickets' }) {
  const parameter = {
    transaction_details: {
      order_id: orderId,
      gross_amount: Math.round(grossAmount), // Midtrans requires integer
    },
    item_details: items.map((item) => ({
      id: item.id,
      name: item.name.substring(0, 50), // Midtrans max 50 chars
      price: Math.round(item.price),
      quantity: item.quantity,
    })),
    customer_details: {
      first_name: customer.name || 'Customer',
      email: customer.email || '',
      phone: customer.phone || '',
    },
    callbacks: {
      finish: `${process.env.FRONTEND_URL || 'http://localhost:3000'}${returnPath}`,
    },
    expiry: {
      unit: 'minutes',
      duration: minutes,
    },
    custom_field1: eventName || '',
  };

  try {
    const snapResponse = await snap.createTransaction(parameter);
    return {
      token: snapResponse.token,
      redirect_url: snapResponse.redirect_url,
    };
  } catch (error) {
    console.error('[Midtrans] Failed to create Snap transaction:', error.message);
    throw Object.assign(new Error(explainMidtransError(error)), { midtrans: true });
  }
}

/**
 * Verify Midtrans notification signature
 * @param {Object} notificationBody - Raw notification body from Midtrans webhook
 * @returns {Promise<Object>} - Verified transaction status
 */
async function verifyNotification(notificationBody) {
  try {
    const statusResponse = await coreApi.transaction.notification(notificationBody);
    return {
      orderId: statusResponse.order_id,
      transactionStatus: statusResponse.transaction_status,
      fraudStatus: statusResponse.fraud_status,
      paymentType: statusResponse.payment_type,
      grossAmount: statusResponse.gross_amount,
      transactionId: statusResponse.transaction_id,
      settlementTime: statusResponse.settlement_time,
    };
  } catch (error) {
    console.error('[Midtrans] Notification verification failed:', error.message);
    throw new Error(`Midtrans verification error: ${error.message}`);
  }
}

/**
 * Check transaction status directly from Midtrans
 * @param {string} orderId
 * @returns {Promise<Object>}
 */
async function checkTransactionStatus(orderId) {
  try {
    const response = await coreApi.transaction.status(orderId);
    return response;
  } catch (error) {
    if (String(error.httpStatusCode) !== '404') console.error('[Midtrans] Status check failed:', error.message);
    throw error;
  }
}

module.exports = {
  snap, coreApi, createSnapTransaction, verifyNotification, checkTransactionStatus,
  isMidtransActive, publicConfig, explainMidtransError,
};
