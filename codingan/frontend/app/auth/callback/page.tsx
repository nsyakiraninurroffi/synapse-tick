'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { useAuthStore } from '@/store/authStore';
import { getDashboardRoute } from '@/lib/utils/roles';
import { Logo } from '@/components/ui/Logo';
import { Loader2 } from 'lucide-react';

/**
 * OAuth Callback Bridge Page
 * 
 * This page is the landing point after a successful Google/Facebook OAuth sign-in.
 * It bridges NextAuth session data → Zustand auth store → redirect to appropriate page.
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { setAuth } = useAuthStore();
  const selesai = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'loading' || selesai.current) return;
    selesai.current = true;

    if (status === 'unauthenticated') {
      router.replace('/login');
      return;
    }

    const data = session as any;
    // Sesi NextAuth hanya jembatan. Setelah dipakai langsung dihapus agar "Keluar" benar-benar keluar.
    signOut({ redirect: false }).then(() => {
      if (data?.backendToken && data?.backendUser) {
        setAuth(data.backendUser, data.backendToken, data.requiresNikCompletion, data.organizerKycStatus);
        window.location.replace(
          data.requiresNikCompletion ? '/auth/complete-profile' : getDashboardRoute(data.backendUser.role)
        );
        return;
      }
      setError(data?.socialError || 'Login sosial gagal. Silakan coba lagi.');
      setTimeout(() => router.replace('/login'), 4000);
    });
  }, [status, session, setAuth, router]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center space-y-6">
        {/* Logo */}
        <div className="flex justify-center mb-4">
          <Logo size="lg" />
        </div>

        {error ? (
          <div className="space-y-3">
            <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto">
              <span className="text-2xl font-bold text-[var(--state-danger)]">!</span>
            </div>
            <p className="text-sm text-red-700 dark:text-red-400 font-medium">{error}</p>
            <p className="text-xs text-[hsl(var(--text-muted))]">Mengalihkan ke halaman login...</p>
          </div>
        ) : (
          <div className="space-y-4">
            <Loader2 className="w-8 h-8 animate-spin text-accent-ink mx-auto" />
            <div>
              <p className="text-sm font-semibold text-[hsl(var(--text-primary))]">
                Memverifikasi akun Anda...
              </p>
              <p className="text-xs text-[hsl(var(--text-muted))] mt-1">
                Menyinkronkan data dari penyedia login
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
