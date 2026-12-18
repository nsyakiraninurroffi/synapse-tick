const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const { HttpError } = require('./lib/http');
const { prisma } = require('./lib/prisma');

function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN.split(',').map((o) => o.trim()) }));
  app.use(express.json({ limit: '200kb' }));
  if (env.NODE_ENV !== 'test') app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  // Longgar karena banyak petugas gate berbagi satu IP venue; login punya batas sendiri.
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 900, skip: () => env.NODE_ENV === 'test' }));

  app.get('/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'database_unreachable' });
    }
  });

  app.get('/api/meta', (_req, res) =>
    res.json({
      data: {
        paymentMode: env.PAYMENT_MODE,
        midtransClientKey: env.MIDTRANS_CLIENT_KEY,
        midtransProduction: env.MIDTRANS_IS_PRODUCTION === 'true',
        feePerTicket: env.FEE_PER_TICKET,
      },
    }));

  app.use('/api/auth', require('./modules/auth/auth.routes'));
  app.use('/api/events', require('./modules/events/events.routes'));
  app.use('/api/orders', require('./modules/orders/orders.routes'));
  app.use('/api/payments', require('./modules/payments/payments.routes'));
  app.use('/api/tickets', require('./modules/tickets/tickets.routes'));
  app.use('/api/wallet', require('./modules/wallet/wallet.routes'));
  app.use('/api/gate', require('./modules/gate/gate.routes'));
  app.use('/api/vendor', require('./modules/vendor/vendor.routes'));
  app.use('/api/organizer', require('./modules/organizer'));
  app.use('/api/admin', require('./modules/admin/admin.routes'));

  app.use((_req, _res, next) => next(new HttpError(404, 'Route tidak ditemukan.')));

  app.use((error, _req, res, _next) => {
    const status = error.status || error.statusCode || 500;
    if (status >= 500) console.error(error);
    res.status(status).json({
      error: {
        message: status >= 500 && !(error instanceof HttpError) ? 'Terjadi kesalahan di server.' : error.message,
        details: error.details,
      },
    });
  });

  return app;
}

module.exports = { createApp };
