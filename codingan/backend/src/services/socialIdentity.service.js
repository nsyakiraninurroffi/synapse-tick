// Memastikan token benar-benar diterbitkan Google atau Facebook untuk aplikasi ini.
// Email dan nama diambil dari jawaban penyedia, bukan dari kiriman browser.

const terisi = (nilai) => !!nilai && !/your[-_]/i.test(nilai);

class SocialError extends Error {
  constructor(message, status = 401) {
    super(message);
    this.status = status;
  }
}

const ambil = async (url) => {
  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  } catch {
    throw new SocialError('Server tidak bisa menghubungi penyedia login. Cek koneksi internet.', 502);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new SocialError('Token login ditolak. Silakan masuk ulang.');
  return data;
};

const google = async (idToken) => {
  const { GOOGLE_CLIENT_ID } = process.env;
  if (!terisi(GOOGLE_CLIENT_ID)) throw new SocialError('Login Google belum diatur. Jalankan npm run social di folder backend.', 503);

  const data = await ambil(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
  const penerbitSah = ['accounts.google.com', 'https://accounts.google.com'].includes(data.iss);
  if (data.aud !== GOOGLE_CLIENT_ID || !penerbitSah) throw new SocialError('Token Google bukan untuk aplikasi ini.');
  if (String(data.email_verified) !== 'true' || !data.email) throw new SocialError('Email Google belum terverifikasi.');
  return { providerId: data.sub, email: data.email, nama: data.name, avatar: data.picture };
};

const facebook = async (accessToken) => {
  const id = process.env.FACEBOOK_APP_ID;
  const secret = process.env.FACEBOOK_APP_SECRET;
  if (!terisi(id) || !terisi(secret)) throw new SocialError('Login Facebook belum diatur. Jalankan npm run social di folder backend.', 503);

  const token = encodeURIComponent(accessToken);
  const cek = await ambil(`https://graph.facebook.com/debug_token?input_token=${token}&access_token=${encodeURIComponent(`${id}|${secret}`)}`);
  if (!cek.data?.is_valid || String(cek.data.app_id) !== id) throw new SocialError('Token Facebook bukan untuk aplikasi ini.');

  const data = await ambil(`https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${token}`);
  if (!data.email) throw new SocialError('Akun Facebook ini tidak membagikan email. Gunakan Google atau daftar dengan email.', 422);
  return { providerId: data.id, email: data.email, nama: data.name, avatar: data.picture?.data?.url };
};

const verifikasi = { google, facebook };

const verifySocialToken = (provider, token) => {
  if (!Object.hasOwn(verifikasi, provider) || typeof token !== 'string' || !token) {
    throw new SocialError('Permintaan login sosial tidak valid.', 400);
  }
  return verifikasi[provider](token);
};

module.exports = { verifySocialToken, SocialError };
