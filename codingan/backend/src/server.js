require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth.routes');
const eventRoutes = require('./routes/event.routes');
const ticketRoutes = require('./routes/ticket.routes');
const paymentRoutes = require('./routes/payment.routes');
const gateRoutes = require('./routes/gate.routes');
const walletRoutes = require('./routes/wallet.routes');
const vendorRoutes = require('./routes/vendor.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const promoRoutes = require('./routes/promo.routes');
const withdrawalRoutes = require('./routes/withdrawal.routes');
const adminRoutes = require('./routes/admin.routes');
const subscriptionRoutes = require('./routes/subscription.routes');
const aiRoutes = require('./routes/ai.routes');
const refundRoutes = require('./routes/refund.routes');
const notificationRoutes = require('./routes/notification.routes');

const uploadRoutes = require('./routes/upload.routes');

const app = express();
const PORT = process.env.PORT || 3001;

// Security Middleware
app.use(helmet());
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://127.0.0.1:3002'
  ],
  credentials: true,
}));

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: { success: false, message: 'Terlalu banyak request, coba lagi nanti.' },
  // Di mode pengembangan/demo satu halaman memanggil banyak endpoint; batas hanya berlaku di produksi.
  skip: () => process.env.NODE_ENV !== 'production',
});
app.use('/api/', limiter);

// Body Parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logger
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health Check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'SaaS Ticketing API is running!',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// Root Route — informasi API
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'SynapseTick API Server',
    version: '1.0.0',
    docs: {
      health: '/health',
      api: '/api/*',
      frontend: process.env.FRONTEND_URL || 'http://localhost:3000',
    },
    hint: 'Buka frontend di http://localhost:3000 untuk mengakses website.',
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/gate', gateRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/promo', promoRoutes);
app.use('/api/withdrawals', withdrawalRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/uploads', uploadRoutes);
// Poster unggahan ditampilkan oleh web di port lain, jadi boleh diambil lintas origin.
app.use('/uploads', express.static(require('path').join(__dirname, '../uploads'), {
  setHeaders: (res) => res.set('Cross-Origin-Resource-Policy', 'cross-origin'),
}));
app.use('/api/ai', aiRoutes);
app.use('/api/refunds', refundRoutes);
app.use('/api/notifications', notificationRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route tidak ditemukan.' });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📚 Health check: http://localhost:${PORT}/health`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
  const { mode, isProduction } = require('./utils/midtrans').publicConfig();
  console.log(mode === 'midtrans'
    ? `💳 Pembayaran: Midtrans ${isProduction ? 'PRODUCTION (uang asli)' : 'Sandbox'}`
    : '💳 Pembayaran: SIMULASI. Untuk Midtrans asli jalankan: npm run midtrans');
  require('./services/payment.service').startPaymentWatcher();
});

// Graceful EADDRINUSE handling — auto-retry after killing stale process
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.warn(`⚠️ Port ${PORT} sedang digunakan. Mencoba menutup proses lama...`);
    const { exec } = require('child_process');
    const killCmd = process.platform === 'win32'
      ? `netstat -ano | findstr :${PORT} | findstr LISTENING`
      : `lsof -ti:${PORT}`;
    exec(killCmd, (_, stdout) => {
      if (stdout && process.platform === 'win32') {
        const pid = stdout.trim().split(/\s+/).pop();
        if (pid && !isNaN(pid)) {
          exec(`taskkill /PID ${pid} /F`, () => {
            console.log(`✅ Proses PID ${pid} dihentikan. Restart server dalam 2 detik...`);
            setTimeout(() => app.listen(PORT), 2000);
          });
        }
      } else if (stdout) {
        exec(`kill -9 ${stdout.trim()}`, () => {
          setTimeout(() => app.listen(PORT), 2000);
        });
      }
    });
  } else {
    console.error('❌ Server error:', err);
  }
});

// Global crash prevention — keep server alive during demo
process.on('uncaughtException', (err) => {
  console.error('🔥 Uncaught Exception (server tetap berjalan):', err.message);
});
process.on('unhandledRejection', (reason) => {
  console.error('🔥 Unhandled Rejection (server tetap berjalan):', reason);
});

module.exports = app;
