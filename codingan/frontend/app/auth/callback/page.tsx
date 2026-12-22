'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useAuthStore } from '@/store/authStore';
import { authAPI } from '@/lib/api';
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
  const { setAuth, isAuthenticated } = useAuthStore();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'loading') return;

    if (status === 'unauthenticated') {
      router.replace('/login');
      return;
    }

    if (status === 'authenticated' && session) {
      const backendToken = (session as any).backendToken;
      const backendUser = (session as any).backendUser;
      const requiresNikCompletion = (session as any).requiresNikCompletion;

      if (backendToken && backendUser) {
        setAuth(backendUser, backendToken, requiresNikCompletion);

        if (requiresNikCompletion) {
          router.replace('/auth/complete-profile');
        } else {
          const targetRoute = getDashboardRoute(backendUser.role);
          router.replace(targetRoute);
        }
      } else if (session.user?.email) {
        // Recovery sync: Call backend social-login directly from client
        authAPI.socialLogin({
          provider: 'oauth',
          email: session.user.email,
          nama: session.user.name || session.user.email.split('@')[0],
          avatar: session.user.image || undefined,
        })
        .then((res) => {
          const { user, token, requiresNikCompletion: reqNik } = res.data.data;
          setAuth(user, token, reqNik);
          if (reqNik) {
            router.replace('/auth/complete-profile');
          } else {
            router.replace(getDashboardRoute(user.role));
          }
        })
        .catch((err) => {
          console.error('Callback recovery sync failed:', err);
          setError('Sinkronisasi dengan server gagal. Silakan login kembali.');
          setTimeout(() => router.replace('/login'), 3000);
        });
      } else {
        setError('Data akun tidak ditemukan. Mengalihkan ke login...');
        setTimeout(() => router.replace('/login'), 3000);
      }
    }
  }, [status, session, setAuth, router, isAuthenticated]);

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
