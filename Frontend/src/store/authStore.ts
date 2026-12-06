import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AccountInfo, JwtTokenResponse } from '@/types/auth.types';

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  expireDate: string | null;
  user: AccountInfo | null;
  permissions: string[];
  isAuthenticated: boolean;
  setAuth: (payload: JwtTokenResponse) => void;
  logout: () => void;
  hasPermission: (rightId: string) => boolean;
}

const extractPermissions = (accountInfo?: AccountInfo | null): string[] => {
  if (!accountInfo?.accountRights) return [];
  return accountInfo.accountRights
    .map((r) => r.rightId)
    .filter((id): id is string => Boolean(id));
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      expireDate: null,
      user: null,
      permissions: [],
      isAuthenticated: false,

      setAuth: (payload) => {
        localStorage.setItem('accessToken', payload.accessToken);
        localStorage.setItem('refreshToken', payload.refreshToken);
        set({
          accessToken: payload.accessToken,
          refreshToken: payload.refreshToken,
          expireDate: payload.expireDate,
          user: payload.accountInfo,
          permissions: extractPermissions(payload.accountInfo),
          isAuthenticated: true,
        });
      },

      logout: () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        set({
          accessToken: null,
          refreshToken: null,
          expireDate: null,
          user: null,
          permissions: [],
          isAuthenticated: false,
        });
      },

      hasPermission: (rightId) => get().permissions.includes(rightId),
    }),
    {
      name: 'auth-storage',
    },
  ),
);
