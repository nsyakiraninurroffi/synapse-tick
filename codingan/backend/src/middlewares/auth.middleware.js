const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
  let token = null;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.query?.token) {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Token tidak ditemukan. Silakan login.' });
  }

  // Demo token fallback — ONLY in development mode for instant testing
  if (process.env.NODE_ENV === 'development' && token === 'mock-demo-jwt-token') {
    req.user = {
      id: 'demo-superadmin-id',
      email: 'admin@demo.com',
      role: 'superadmin',
      nama: 'Super Admin HQ',
    };
    return next();
  }

  try {
    if (!process.env.JWT_SECRET) {
      console.error('❌ FATAL: JWT_SECRET is not set in environment variables!');
      return res.status(500).json({ success: false, message: 'Server configuration error.' });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token sudah kadaluarsa. Silakan login kembali.' });
    }
    return res.status(401).json({ success: false, message: 'Token tidak valid.' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    // Super Admin has global override permission
    if (req.user?.role === 'superadmin' || req.user?.role === 'admin') {
      return next();
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak. Hanya ${roles.join(', ')} yang diizinkan.`,
      });
    }
    next();
  };
};

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }
  const token = authHeader.split(' ')[1];
  try {
    if (!process.env.JWT_SECRET) return next();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
  } catch {
    req.user = null;
  }
  next();
};

module.exports = {
  authenticate,
  authorize,
  optionalAuth,
  authMiddleware: authenticate,
  roleMiddleware: authorize,
};
