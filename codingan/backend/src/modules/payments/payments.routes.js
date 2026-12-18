const express = require('express');
const env = require('../../config/env');
const { HttpError, route } = require('../../lib/http');
const payments = require('./payments.service');
const midtrans = require('./midtrans');

const router = express.Router();

router.post('/midtrans/notification', route(async (req) => {
  if (env.PAYMENT_MODE !== 'midtrans') throw new HttpError(404, 'Route tidak ditemukan.');
  if (!midtrans.validSignature(req.body)) throw new HttpError(403, 'Tanda tangan tidak valid.');
  // Kegagalan dibalas 5xx agar Midtrans mengirim ulang.
  await payments.applyGatewayStatus(req.body);
}));

module.exports = router;
