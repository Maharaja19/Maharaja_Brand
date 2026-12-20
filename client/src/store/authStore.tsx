import React from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { api } from '../services/api';
import type { User, Address } from '@maharaja-brands/shared';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  sendOTP: (phone: string) => Promise<void>;
  verifyOTP: (phone: string, otp: string) => Promise<void>;
  login: (user: User, accessToken: string, refreshToken: string) => void;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  addAddress: (address: Omit<Address, 'id' | 'createdAt'>) => Promise<void>;
  updateAddress: (id: string, address: Partial<Address>) => Promise<void>;
  deleteAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      sendOTP: async (phone: string) => {
        set({ isLoading: true, error: null });
        try {
          await api.post('/auth/send-otp', { phone });
          set({ isLoading: false });
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : 'Failed to send OTP';
          set({ isLoading: false, error: message });
          throw error;
        }
      },

      verifyOTP: async (phone: string, otp: string) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post('/auth/verify-otp', { phone, otp });
          const { user, accessToken, refreshToken } = response.data.data;
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          set({
            user,
            accessToken,
            refreshToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : 'Invalid OTP';
          set({ isLoading: false, error: message });
          throw error;
        }
      },

      login: (user: User, accessToken: string, refreshToken: string) => {
        api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        set({ user, accessToken, refreshToken, isAuthenticated: true });
      },

      logout: async () => {
        try {
          await api.post('/auth/logout');
        } catch {
          // Ignore logout errors
        } finally {
          delete api.defaults.headers.common['Authorization'];
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
          });
        }
      },

      refreshAccessToken: async () => {
        const { refreshToken } = get();
        if (!refreshToken) throw new Error('No refresh token');

        try {
          const response = await api.post('/auth/refresh', { refreshToken });
          const { accessToken, refreshToken: newRefreshToken } = response.data.data;
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          set({ accessToken, refreshToken: newRefreshToken });
        } catch {
          get().logout();
          throw new Error('Session expired');
        }
      },

      updateProfile: async (data: Partial<User>) => {
        set({ isLoading: true });
        try {
          const response = await api.put('/auth/profile', data);
          set({ user: response.data.data, isLoading: false });
        } catch (error: unknown) {
          set({ isLoading: false });
          throw error;
        }
      },

      addAddress: async (address: Omit<Address, 'id' | 'createdAt'>) => {
        set({ isLoading: true });
        try {
          const response = await api.post('/auth/addresses', address);
          const updatedUser = response.data.data;
          set({ user: updatedUser, isLoading: false });
        } catch (error: unknown) {
          set({ isLoading: false });
          throw error;
        }
      },

      updateAddress: async (id: string, address: Partial<Address>) => {
        set({ isLoading: true });
        try {
          const response = await api.put(`/auth/addresses/${id}`, address);
          const updatedUser = response.data.data;
          set({ user: updatedUser, isLoading: false });
        } catch (error: unknown) {
          set({ isLoading: false });
          throw error;
        }
      },

      deleteAddress: async (id: string) => {
        set({ isLoading: true });
        try {
          const response = await api.delete(`/auth/addresses/${id}`);
          const updatedUser = response.data.data;
          set({ user: updatedUser, isLoading: false });
        } catch (error: unknown) {
          set({ isLoading: false });
          throw error;
        }
      },

      setDefaultAddress: async (id: string) => {
        set({ isLoading: true });
        try {
          const response = await api.put(`/auth/addresses/${id}/default`);
          const updatedUser = response.data.data;
          set({ user: updatedUser, isLoading: false });
        } catch (error: unknown) {
          set({ isLoading: false });
          throw error;
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.accessToken) {
          api.defaults.headers.common['Authorization'] = `Bearer ${state.accessToken}`;
        }
      },
    }
  )
);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}