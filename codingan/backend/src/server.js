const env = require('./config/env');
const { createApp } = require('./app');
const { prisma } = require('./lib/prisma');
const { startMaintenance } = require('./jobs/maintenance');

const server = createApp().listen(env.PORT, () => {
  console.log(`SynapseTick API di http://localhost:${env.PORT} (pembayaran: ${env.PAYMENT_MODE})`);
});
const stopMaintenance = startMaintenance();

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopMaintenance();
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  });
}
