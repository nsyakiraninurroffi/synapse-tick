import { create } from 'zustand';
import { authAPI } from '@/lib/api';

interface User {
  id: string;
  nama: string;
  email: string;
  role: 'pengunjung' | 'organizer' | 'staff' | 'vendor' | 'superadmin' | 'admin' | string;
  nikKtp?: string | null;
  isKycVerified?: boolean;
  wallet?: { id: string; saldo: number; nfcUid: string | null };
  organizerProfile?: { kycStatus: string; namaPerusahaan?: string } | null;
  subscription?: { tier: string; activeEventLimit: number } | null;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  requiresNikCompletion: boolean;
  organizerKycStatus: string | null;
  setAuth: (user: User, token: string, requiresNik?: boolean, kycStatus?: string | null) => void;
  login: (email: string, password: string) => Promise<{ requiresNikCompletion: boolean; organizerKycStatus: string | null }>;
  logout: () => void;
  loadFromStorage: () => void;
  refreshUser: () => Promise<void>;
  setNikCompleted: () => void;
}

// Synchronous initial state resolution from localStorage
const getInitialAuthState = () => {
  if (typeof window !== 'undefined') {
    try {
      const token = localStorage.getItem('token');
      const userStr = localStorage.getItem('user');
      const nikFlag = localStorage.getItem('requiresNikCompletion') === 'true';
      const kycStatus = localStorage.getItem('organizerKycStatus');
      if (token && userStr) {
        const user = JSON.parse(userStr);
        return {
          user,
          token,
          isAuthenticated: true,
          requiresNikCompletion: nikFlag,
          organizerKycStatus: kycStatus,
        };
      }
    } catch {
      // ignore
    }
  }
  return {
    user: null,
    token: null,
    isAuthenticated: false,
    requiresNikCompletion: false,
    organizerKycStatus: null,
  };
};

const initialState = getInitialAuthState();

export const useAuthStore = create<AuthState>((set, get) => ({
  user: initialState.user,
  token: initialState.token,
  isLoading: false,
  isAuthenticated: initialState.isAuthenticated,
  requiresNikCompletion: initialState.requiresNikCompletion,
  organizerKycStatus: initialState.organizerKycStatus,

  setAuth: (user: User, token: string, requiresNik = false, kycStatus: string | null = null) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      if (requiresNik) {
        localStorage.setItem('requiresNikCompletion', 'true');
      } else {
        localStorage.removeItem('requiresNikCompletion');
      }
      if (kycStatus) {
        localStorage.setItem('organizerKycStatus', kycStatus);
      } else {
        localStorage.removeItem('organizerKycStatus');
      }
    }
    set({
      user,
      token,
      isAuthenticated: true,
      requiresNikCompletion: requiresNik,
      organizerKycStatus: kycStatus,
    });
  },

  loadFromStorage: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      const userStr = localStorage.getItem('user');
      const nikFlag = localStorage.getItem('requiresNikCompletion') === 'true';
      const kycStatus = localStorage.getItem('organizerKycStatus');
      if (token && userStr) {
        try {
          const user = JSON.parse(userStr);
          set({
            user,
            token,
            isAuthenticated: true,
            requiresNikCompletion: nikFlag,
            organizerKycStatus: kycStatus,
          });
        } catch {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          localStorage.removeItem('requiresNikCompletion');
          localStorage.removeItem('organizerKycStatus');
        }
      }
    }
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const response = await authAPI.login({ email, password });
      const { user, token, requiresNikCompletion, organizerKycStatus } = response.data.data;
      get().setAuth(user, token, requiresNikCompletion, organizerKycStatus || null);
      set({ isLoading: false });
      return {
        requiresNikCompletion: requiresNikCompletion || false,
        organizerKycStatus: organizerKycStatus || null,
      };
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('requiresNikCompletion');
      localStorage.removeItem('organizerKycStatus');
    }
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      requiresNikCompletion: false,
      organizerKycStatus: null,
    });
  },

  refreshUser: async () => {
    try {
      const response = await authAPI.getMe();
      const user = response.data.data;
      const nikCompleted = !!user.nikKtp;
      const kycStatus = user.organizerProfile?.kycStatus || null;
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(user));
        if (nikCompleted) {
          localStorage.removeItem('requiresNikCompletion');
        }
        if (kycStatus) {
          localStorage.setItem('organizerKycStatus', kycStatus);
        }
      }
      set({
        user,
        requiresNikCompletion: !nikCompleted && user.role === 'pengunjung',
        organizerKycStatus: kycStatus,
      });
    } catch {
      get().logout();
    }
  },

  setNikCompleted: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('requiresNikCompletion');
    }
    set({ requiresNikCompletion: false });
  },
}));
