import { getProviders, signIn } from 'next-auth/react';
import { toast } from 'sonner';

/** Masuk atau daftar lewat Google/Facebook. Mengembalikan false kalau tidak jadi dialihkan. */
export async function signInSocial(id: 'google' | 'facebook', name: string) {
  const providers = await getProviders();
  if (!providers?.[id]) {
    toast.info(`Login ${name} belum diatur. Jalankan "npm run social" di folder backend.`, { duration: 7000 });
    return false;
  }
  await signIn(id, { callbackUrl: '/auth/callback' });
  return true;
}
