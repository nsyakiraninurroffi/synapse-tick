const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { prisma } = require('./prisma');
const { HttpError } = require('./http');

const signToken = (user) => jwt.sign({ sub: user.id }, env.JWT_SECRET, { expiresIn: '7d' });

/** Peran dibaca dari database pada tiap permintaan, sehingga pencabutan akses langsung berlaku. */
async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) throw new HttpError(401, 'Silakan masuk terlebih dahulu.');
    let payload;
    try {
      payload = jwt.verify(header.slice(7), env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch {
      throw new HttpError(401, 'Sesi berakhir. Silakan masuk kembali.');
    }
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!user) throw new HttpError(401, 'Akun tidak ditemukan.');
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

const requireRole = (...roles) => [
  authenticate,
  (req, _res, next) =>
    roles.includes(req.user.role) ? next() : next(new HttpError(403, 'Kamu tidak punya akses ke halaman ini.')),
];

module.exports = { signToken, authenticate, requireRole };
