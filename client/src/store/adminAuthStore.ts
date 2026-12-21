import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import axios from 'axios';
import type { Permission } from '@maharaja-brands/shared';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export interface AdminUserSession {
  id: string;
  username: string;
  email: string;
  name: string;
  role: 'super-admin' | 'admin' | 'manager' | 'staff';
  permissions: Permission[];
}

interface AdminAuthState {
  admin: AdminUserSession | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (perm: Permission) => boolean;
  isOwner: () => boolean;
  clearError: () => void;
}

export const useAdminAuthStore = create<AdminAuthState>()(
  persist(
    (set, get) => ({
      admin: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (username: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/admin/login`, { username, password });
          const { admin, accessToken, refreshToken } = response.data.data;
          set({
            admin,
            accessToken,
            refreshToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (err: unknown) {
          const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message || 'Login failed';
          set({ isLoading: false, error: msg });
          throw err;
        }
      },

      logout: async () => {
        const token = get().accessToken;
        try {
          if (token) {
            await axios.post(`${API_BASE_URL}/auth/admin/logout`, {}, {
              headers: { Authorization: `Bearer ${token}` },
            });
          }
        } catch {
          // Clear local session even if server logout fails
        } finally {
          set({
            admin: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
            error: null,
          });
        }
      },

      hasPermission: (perm: Permission) => {
        const admin = get().admin;
        if (!admin) return false;
        return admin.role === 'super-admin' || admin.permissions.includes(perm);
      },

      isOwner: () => get().admin?.role === 'super-admin',

      clearError: () => set({ error: null }),
    }),
    {
      name: 'admin-auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        admin: state.admin,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
