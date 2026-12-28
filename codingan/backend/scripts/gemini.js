/**
 * Pasang API key Gemini ke backend/.env lalu uji ke server Google.
 *   npm run gemini
 * Kunci dibuat di https://aistudio.google.com/apikey
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const root = path.join(__dirname, '..');
const envFile = path.join(root, '.env');

const stop = (message) => {
  console.log(`\nGAGAL  ${message}\n       Tidak ada yang disimpan.`);
  process.exit(1);
};

(async () => {
  console.log('Buat API key di https://aistudio.google.com/apikey');
  console.log('Kunci hanya disimpan di backend/.env di komputer ini (tidak ikut ke GitHub).\n');

  const rl = readline.createInterface({ input: process.stdin });
  process.stdout.write('Gemini API Key: ');
  const { value = '' } = await rl[Symbol.asyncIterator]().next();
  rl.close();
  const key = value.replace(/["'\s]/g, '');
  if (!/^[\w.-]{20,}$/.test(key)) stop('Format API key tidak dikenali. Salin ulang seluruh kuncinya.');

  console.log('Menguji ke Gemini (bisa sampai 1 menit)...');
  process.env.GEMINI_API_KEY = key;
  const { generateText } = require('../src/services/gemini.service');
  let sibuk = '';
  await generateText('Jawab sangat singkat.', 'Balas satu kata: siap').catch((error) => {
    // Server penuh atau lambat bukan salah kunci: simpan saja. Selain itu, batalkan.
    if (![429, 503, 504].includes(error.status)) stop(error.message);
    sibuk = error.message;
  });

  if (!fs.existsSync(envFile)) fs.copyFileSync(path.join(root, '.env.example'), envFile);
  const text = fs.readFileSync(envFile, 'utf8');
  const line = `GEMINI_API_KEY="${key}"`;
  const pattern = /^GEMINI_API_KEY=.*$/m;
  fs.writeFileSync(envFile, pattern.test(text) ? text.replace(pattern, () => line) : `${text.trimEnd()}\n${line}\n`);
  console.log(
    sibuk
      ? `\nDISIMPAN  Kunci tersimpan, tapi belum terbukti jalan: ${sibuk}`
      : '\nOK     Gemini aktif.',
  );
  console.log('       Tutup semua jendela server, lalu jalankan START_DEMO.bat lagi.');
})();
