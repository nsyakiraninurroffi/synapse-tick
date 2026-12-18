const { expireStaleOrders } = require('../modules/orders/orders.service');

/** Lepaskan stok dari pesanan yang tidak dibayar tepat waktu. */
function startMaintenance(intervalMs = 30_000) {
  const timer = setInterval(() => {
    expireStaleOrders().catch((error) => console.error('Gagal membersihkan pesanan:', error.message));
  }, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}

module.exports = { startMaintenance };
