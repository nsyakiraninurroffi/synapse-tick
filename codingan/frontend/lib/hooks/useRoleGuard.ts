import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { getDashboardRoute } from '@/lib/utils/roles';

/**
 * Hook: useRoleGuard
 * Protects a page by ensuring the user is authenticated AND has one of the allowed roles.
 * If not authenticated → redirects to /login.
 * If wrong role → redirects to their correct dashboard.
 *
 * @param allowedRoles - Array of allowed roles, e.g. ['organizer']
 * @returns { isAuthorized, isLoading, user }
 */
export function useRoleGuard(allowedRoles: string[]) {
  const router = useRouter();
  const { isAuthenticated, user, loadFromStorage } = useAuthStore();

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }

    if (user?.role) {
      // Super admin bypass — can access any dashboard
      const normalizedRole = String(user.role).toLowerCase();
      if (normalizedRole === 'superadmin' || normalizedRole === 'admin') {
        return; // Allow access
      }

      // Check if user has the required role
      if (!allowedRoles.includes(normalizedRole)) {
        router.replace(getDashboardRoute(user.role));
      }
    }
  }, [isAuthenticated, user, router, allowedRoles]);

  const normalizedRole = String(user?.role || '').toLowerCase();
  const isAuthorized =
    isAuthenticated &&
    user?.role !== undefined &&
    (allowedRoles.includes(normalizedRole) ||
      normalizedRole === 'superadmin' ||
      normalizedRole === 'admin');

  return { isAuthorized, isLoading: !isAuthenticated, user };
}
