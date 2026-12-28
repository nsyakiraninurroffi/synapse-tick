/**
 * Pasang pengirim email (Gmail) ke backend/.env lalu kirim contoh email selamat datang.
 *   npm run email
 * Butuh App Password: https://myaccount.google.com/apppasswords (Verifikasi 2 Langkah harus aktif).
 */
const fs = require('fs');
const path = require('path');
const tanya = require('./tanya');

const root = path.join(__dirname, '..');
const envFile = path.join(root, '.env');

const stop = (message) => {
  console.log(`\nGAGAL  ${message}\n       Tidak ada yang disimpan.`);
  process.exit(1);
};

(async () => {
  console.log('Buat App Password di https://myaccount.google.com/apppasswords');
  console.log('App Password tidak akan tampil saat ditempel. Disimpan hanya di backend/.env.\n');
  const input = tanya();
  const user = await input.biasa('Alamat Gmail pengirim: ');
  const pass = await input.rahasia('App Password (16 huruf): ');
  input.tutup();
  if (!/^[^@]+@[^@]+\.[^@]+$/.test(user)) stop('Alamat email tidak dikenali.');
  if (!/^[a-z]{16}$/i.test(pass)) stop('App Password terdiri dari 16 huruf. Ini bukan password Gmail biasa.');

  if (!fs.existsSync(envFile)) fs.copyFileSync(path.join(root, '.env.example'), envFile);
  require('dotenv').config({ path: envFile });
  Object.assign(process.env, { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass });

  console.log('Mengirim contoh email ke alamatmu sendiri...');
  const { kirimSelamatDatang } = require('../src/utils/welcomeEmail');
  const hasil = await kirimSelamatDatang({ nama: user.split('@')[0], email: user, role: 'pengunjung' });
  if (!hasil.success) stop(`Gmail menolak: ${hasil.reason || 'cek alamat dan App Password'}`);

  let text = fs.readFileSync(envFile, 'utf8');
  for (const [name, value] of [['GMAIL_USER', user], ['GMAIL_APP_PASSWORD', pass]]) {
    const line = `${name}="${value}"`;
    const pattern = new RegExp(`^${name}=.*$`, 'm');
    text = pattern.test(text) ? text.replace(pattern, () => line) : `${text.trimEnd()}\n${line}\n`;
  }
  fs.writeFileSync(envFile, text);
  console.log('\nOK     Cek kotak masuk (atau Spam). Tutup server, lalu jalankan START_DEMO.bat lagi.');
})();
