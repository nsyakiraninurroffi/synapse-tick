/** Membuat .env dari .env.example dengan JWT_SECRET acak. Tidak menimpa .env yang sudah ada. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const target = path.join(__dirname, '..', '.env');
if (fs.existsSync(target)) {
  console.log('.env sudah ada, tidak diubah.');
} else {
  const example = fs.readFileSync(path.join(__dirname, '..', '.env.example'), 'utf8');
  fs.writeFileSync(target, example.replace('JWT_SECRET=""', `JWT_SECRET="${crypto.randomBytes(48).toString('base64url')}"`));
  console.log('.env dibuat. Periksa DATABASE_URL lalu jalankan: npm run db:deploy && npm run db:seed');
}
