/**
 * Pasang kunci login Google dan Facebook ke backend/.env dan frontend/.env.local.
 *   npm run social
 * Tekan Enter kosong untuk melewati salah satu penyedia.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');

const backend = path.join(__dirname, '..');
const frontend = path.join(backend, '..', 'frontend');

const save = (file, example, values) => {
  if (!fs.existsSync(file)) fs.copyFileSync(example, file);
  let text = fs.readFileSync(file, 'utf8');
  for (const [name, value] of Object.entries(values)) {
    const line = `${name}="${value}"`;
    const pattern = new RegExp(`^${name}=.*$`, 'm');
    text = pattern.test(text) ? text.replace(pattern, () => line) : `${text.trimEnd()}\n${line}\n`;
  }
  fs.writeFileSync(file, text);
};

const stop = (message) => {
  console.log(`\nGAGAL  ${message}\n       Tidak ada yang disimpan.`);
  process.exit(1);
};

(async () => {
  console.log('Kunci hanya disimpan di komputer ini (tidak ikut ke GitHub).');
  console.log('Tekan Enter saja untuk melewati.\n');

  const rl = readline.createInterface({ input: process.stdin });
  const lines = rl[Symbol.asyncIterator]();
  const ask = async (label) => {
    process.stdout.write(label);
    const { value = '' } = await lines.next();
    return value.replace(/["'\s]/g, '');
  };

  const backendValues = {};
  const frontendValues = {};

  console.log('Google: https://console.cloud.google.com/auth/clients');
  console.log('Redirect URI: http://localhost:3000/api/auth/callback/google');
  const googleId = await ask('Google Client ID: ');
  if (googleId) {
    if (!googleId.endsWith('.apps.googleusercontent.com')) stop('Client ID harus berakhiran .apps.googleusercontent.com');
    const googleSecret = await ask('Google Client Secret: ');
    if (!googleSecret) stop('Client Secret Google wajib diisi.');
    backendValues.GOOGLE_CLIENT_ID = googleId;
    Object.assign(frontendValues, { GOOGLE_CLIENT_ID: googleId, GOOGLE_CLIENT_SECRET: googleSecret });
  }

  console.log('\nFacebook: https://developers.facebook.com/apps  >  App settings  >  Basic');
  const appId = await ask('Facebook App ID: ');
  if (appId) {
    if (!/^\d{6,}$/.test(appId)) stop('App ID Facebook hanya berisi angka.');
    const appSecret = await ask('Facebook App Secret: ');
    if (!appSecret) stop('App Secret Facebook wajib diisi.');
    console.log('Menguji ke Facebook...');
    const res = await fetch(`https://graph.facebook.com/${appId}?access_token=${encodeURIComponent(`${appId}|${appSecret}`)}`)
      .catch(() => stop('Tidak bisa menghubungi Facebook. Cek koneksi internet.'));
    if (!res.ok) stop('Facebook menolak App ID atau App Secret ini.');
    Object.assign(backendValues, { FACEBOOK_APP_ID: appId, FACEBOOK_APP_SECRET: appSecret });
    Object.assign(frontendValues, { FACEBOOK_CLIENT_ID: appId, FACEBOOK_CLIENT_SECRET: appSecret });
  }
  rl.close();

  if (!Object.keys(backendValues).length) return console.log('\nTidak ada kunci yang diisi.');

  const envLocal = path.join(frontend, '.env.local');
  const lama = fs.existsSync(envLocal) ? fs.readFileSync(envLocal, 'utf8') : '';
  if (!/^NEXTAUTH_SECRET=(?!.*your-)\S+/m.test(lama)) frontendValues.NEXTAUTH_SECRET = crypto.randomBytes(32).toString('base64');

  save(path.join(backend, '.env'), path.join(backend, '.env.example'), backendValues);
  save(envLocal, path.join(frontend, '.env.local.example'), frontendValues);
  console.log('\nOK     Tersimpan. Tutup semua jendela server, lalu jalankan START_DEMO.bat lagi.');
})();
