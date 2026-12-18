/**
 * Menjalankan tes integrasi pada database TERPISAH (TEST_DATABASE_URL) yang akan dikosongkan.
 * Siapkan sekali: DATABASE_URL=<url-test> npx prisma migrate deploy
 */
const { spawnSync } = require('node:child_process');
require('dotenv').config();

const url = process.env.TEST_DATABASE_URL;
if (!url || !/test/i.test(new URL(url).pathname)) {
  console.error('Set TEST_DATABASE_URL ke database yang namanya mengandung "test". Isinya akan dihapus.');
  process.exit(1);
}

const result = spawnSync(process.execPath, ['--test', '--test-concurrency=1', 'tests/api.test.js'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: url,
    NODE_ENV: 'test',
    PAYMENT_MODE: 'simulator',
    QUEUE_MAX_ACTIVE: '1',
    QUEUE_MIN_WAIT_SECONDS: '0',
  },
});
process.exit(result.status ?? 1);
