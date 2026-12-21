import api from './api';

export interface PublicShopSettings {
  name: { ta: string; en: string };
  tagline?: { ta: string; en: string };
  phone: string;
  email: string;
  address: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
    phone?: string;
  };
  delivery?: {
    enabled: boolean;
    charge: { amount: number; currency: 'INR' };
    minimumOrder: { amount: number; currency: 'INR' };
    freeDeliveryAbove: { amount: number; currency: 'INR' };
  };
  pickup?: {
    enabled: boolean;
    address?: {
      name?: string;
      phone?: string;
      line1?: string;
      line2?: string;
      city?: string;
      state?: string;
      pincode?: string;
    };
  };
}

export const FALLBACK_PUBLIC_SETTINGS: PublicShopSettings = {
  name: { ta: 'மகாராஜா பிராண்ட்', en: 'Maharaja Brands' },
  tagline: { ta: 'தரமான மளிகை & பலசரக்கு', en: 'Quality Spices & Groceries' },
  phone: '',
  email: '',
  address: {
    line1: '',
    line2: '',
    city: 'Udangudi',
    state: 'Tamil Nadu',
    pincode: '628203',
  },
  delivery: {
    enabled: true,
    charge: { amount: 0, currency: 'INR' },
    minimumOrder: { amount: 0, currency: 'INR' },
    freeDeliveryAbove: { amount: 500, currency: 'INR' },
  },
  pickup: {
    enabled: true,
  },
};

export const settingsService = {
  async getPublicSettings(): Promise<PublicShopSettings> {
    const response = await api.get('/settings/public');
    return response.data.data;
  },
};

export default settingsService;
