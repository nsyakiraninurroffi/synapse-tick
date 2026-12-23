/**
 * Pasang kunci Midtrans ke backend/.env lalu uji ke server Midtrans.
 *   npm run midtrans            isi Server Key dan Client Key
 *   npm run midtrans -- off     kembali ke mode simulasi (kunci tetap disimpan)
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const root = path.join(__dirname, '..');
const envFile = path.join(root, '.env');

const readEnv = () => {
  if (!fs.existsSync(envFile)) fs.copyFileSync(path.join(root, '.env.example'), envFile);
  return fs.readFileSync(envFile, 'utf8');
};

const save = (values) => {
  let text = readEnv();
  for (const [name, value] of Object.entries(values)) {
    const line = `${name}="${value}"`;
    const pattern = new RegExp(`^${name}=.*$`, 'm');
    text = pattern.test(text) ? text.replace(pattern, () => line) : `${text.trimEnd()}\n${line}\n`;
  }
  fs.writeFileSync(envFile, text);
};

const questions = () => {
  const rl = readline.createInterface({ input: process.stdin });
  const lines = rl[Symbol.asyncIterator]();
  return {
    ask: async (label) => {
      process.stdout.write(label);
      const { value = '' } = await lines.next();
      return value.replace(/["'\s]/g, '');
    },
    close: () => rl.close(),
  };
};

const stop = (message) => {
  console.log(`\nGAGAL  ${message}`);
  process.exit(1);
};

(async () => {
  if (process.argv[2] === 'off') {
    save({ PAYMENT_MODE: 'simulasi' });
    return console.log('Mode simulasi aktif. Restart backend supaya berlaku.');
  }

  console.log('Ambil kunci di https://dashboard.sandbox.midtrans.com  >  Settings  >  Access Keys');
  console.log('Kunci hanya disimpan di backend/.env di komputer ini (tidak ikut ke GitHub).\n');
  const input = questions();
  const serverKey = await input.ask('Server Key: ');
  const clientKey = await input.ask('Client Key: ');
  input.close();

  if (!/^(SB-)?Mid-server-[\w-]{8,}$/.test(serverKey)) stop('Server Key harus diawali "SB-Mid-server-" atau "Mid-server-".');
  if (!/^(SB-)?Mid-client-[\w-]{8,}$/.test(clientKey)) stop('Client Key harus diawali "SB-Mid-client-" atau "Mid-client-".');

  const values = {
    MIDTRANS_SERVER_KEY: serverKey,
    MIDTRANS_CLIENT_KEY: clientKey,
    MIDTRANS_IS_PRODUCTION: 'false',
    PAYMENT_MODE: 'midtrans',
  };
  console.log('\nMenguji ke Midtrans Sandbox...');
  Object.assign(process.env, values);
  const { createSnapTransaction } = require('../src/utils/midtrans');
  try {
    await createSnapTransaction({
      orderId: `CEK-${Date.now()}`,
      grossAmount: 10000,
      customer: { name: 'Cek Kunci', email: 'cek@synapsetick.com' },
      items: [{ id: 'cek', name: 'Cek koneksi', price: 10000, quantity: 1 }],
    });
  } catch (error) {
    stop(`${error.message}\n       Kunci belum disimpan.`);
  }
  save(values);
  console.log('OK     Midtrans Sandbox menerima kunci ini. Tersimpan di backend/.env');
  console.log('\nSelesai. Restart backend (tutup lalu jalankan START_DEMO.bat lagi).');
})();
