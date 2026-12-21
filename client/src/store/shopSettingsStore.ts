import { create } from 'zustand';
import {
  settingsService,
  FALLBACK_PUBLIC_SETTINGS,
  type PublicShopSettings,
} from '../services/settingsService';

interface ShopSettingsState {
  settings: PublicShopSettings;
  loaded: boolean;
  isLoading: boolean;
  fetchSettings: () => Promise<void>;
}

export const useShopSettingsStore = create<ShopSettingsState>((set, get) => ({
  settings: FALLBACK_PUBLIC_SETTINGS,
  loaded: false,
  isLoading: false,

  fetchSettings: async () => {
    if (get().loaded || get().isLoading) return;
    set({ isLoading: true });
    try {
      const data = await settingsService.getPublicSettings();
      set({
        settings: {
          ...FALLBACK_PUBLIC_SETTINGS,
          ...data,
          address: {
            ...FALLBACK_PUBLIC_SETTINGS.address,
            ...(data?.address || {}),
          },
        },
        loaded: true,
        isLoading: false,
      });
    } catch {
      // Keep neutral non-PII fallback when backend settings are unavailable
      set({ loaded: true, isLoading: false });
    }
  },
}));
