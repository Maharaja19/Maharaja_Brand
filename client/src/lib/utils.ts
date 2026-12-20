import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Money, Language } from '@maharaja-brands/shared';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: string = 'INR', language: Language = 'ta'): string {
  const formatter = new Intl.NumberFormat(language === 'ta' ? 'ta-IN' : 'en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return formatter.format(amount);
}

export function formatMoney(money: Money, language: Language = 'ta'): string {
  return formatCurrency(money.amount, money.currency, language);
}

export function formatDate(date: string | Date, language: Language = 'ta'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(date: string | Date, language: Language = 'ta'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(date: string | Date, language: Language = 'ta'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const seconds = Math.floor((now.getTime() - d.getTime()) / 1000);

  const intervals: Record<string, number> = {
    year: 31536000,
    month: 2592000,
    week: 604800,
    day: 86400,
    hour: 3600,
    minute: 60,
    second: 1,
  };

  const labels: Record<string, Record<Language, string>> = {
    year: { ta: 'வருடம் முன்', en: 'year ago' },
    month: { ta: 'மாதம் முன்', en: 'month ago' },
    week: { ta: 'வாரம் முன்', en: 'week ago' },
    day: { ta: 'நாள் முன்', en: 'day ago' },
    hour: { ta: 'மணி நேரம் முன்', en: 'hour ago' },
    minute: { ta: 'நிமிடம் முன்', en: 'minute ago' },
    second: { ta: 'வினாடிகள் முன்', en: 'seconds ago' },
  };

  for (const [unit, secondsInUnit] of Object.entries(intervals)) {
    const interval = Math.floor(seconds / secondsInUnit);
    if (interval >= 1) {
      const label = labels[unit][language];
      return interval === 1 ? label : `${interval} ${label}`;
    }
  }

  return labels.second[language];
}

export function getOrderStatusLabel(status: string, language: Language = 'ta'): string {
  const labels: Record<string, Record<Language, string>> = {
    pending: { ta: 'தேவைப்படுத்தப்பட்டது', en: 'Pending' },
    payment_pending: { ta: 'கட்டணம் انتظارத்தில்', en: 'Payment Pending' },
    payment_verified: { ta: 'கட்டணம் சரிபார்க்கப்பட்டது', en: 'Payment Verified' },
    customer_contacted: { ta: 'வாடிக்கையாளர் தொடர்பு கொள்ளப்பட்டது', en: 'Customer Contacted' },
    address_verified: { ta: 'முகவரி சரிபார்க்கப்பட்டது', en: 'Address Verified' },
    confirmed: { ta: 'உறுதி செய்யப்பட்டது', en: 'Confirmed' },
    preparing: { ta: 'தயாராகுகிறது', en: 'Preparing' },
    ready_for_dispatch: { ta: 'அனுப்பத்திற்கு தயார்', en: 'Ready for Dispatch' },
    dispatched: { ta: 'அனுப்பப்பட்டது', en: 'Dispatched' },
    out_for_delivery: { ta: 'விநியோகத்தில்', en: 'Out for Delivery' },
    delivered: { ta: 'வசதி செய்யப்பட்டது', en: 'Delivered' },
    completed: { ta: 'முடிந்தது', en: 'Completed' },
    cancelled: { ta: 'ரத்து செய்யப்பட்டது', en: 'Cancelled' },
    refunded: { ta: 'திரும்பி வைக்கப்பட்டது', en: 'Refunded' },
    failed: { ta: 'தவறியது', en: 'Failed' },
  };
  return labels[status]?.[language] || status;
}

export function getOrderStatusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    payment_pending: 'bg-orange-100 text-orange-800',
    payment_verified: 'bg-blue-100 text-blue-800',
    customer_contacted: 'bg-purple-100 text-purple-800',
    address_verified: 'bg-indigo-100 text-indigo-800',
    confirmed: 'bg-green-100 text-green-800',
    preparing: 'bg-blue-100 text-blue-800',
    ready_for_dispatch: 'bg-teal-100 text-teal-800',
    dispatched: 'bg-cyan-100 text-cyan-800',
    out_for_delivery: 'bg-orange-100 text-orange-800',
    delivered: 'bg-green-100 text-green-800',
    completed: 'bg-emerald-100 text-emerald-800',
    cancelled: 'bg-red-100 text-red-800',
    refunded: 'bg-gray-100 text-gray-800',
    failed: 'bg-red-100 text-red-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}

export function getPaymentStatusLabel(status: string, language: Language = 'ta'): string {
  const labels: Record<string, Record<Language, string>> = {
    pending: { ta: 'நிலநாட்டம்', en: 'Pending' },
    processing: { ta: 'செயலாக்கப்படுகிறது', en: 'Processing' },
    completed: { ta: 'முடிந்தது', en: 'Completed' },
    failed: { ta: 'தவறியது', en: 'Failed' },
    refunded: { ta: 'திரும்பி வைக்கப்பட்டது', en: 'Refunded' },
    cancelled: { ta: 'ரத்து செய்யப்பட்டது', en: 'Cancelled' },
  };
  return labels[status]?.[language] || status;
}

export function getPaymentMethodLabel(method: string, language: Language = 'ta'): string {
  const labels: Record<string, Record<Language, string>> = {
    upi: { ta: 'UPI', en: 'UPI' },
    card: { ta: 'அட்டை', en: 'Card' },
    netbanking: { ta: 'நெற்றுல் வங்கி', en: 'Net Banking' },
    wallet: { ta: 'பூசை', en: 'Wallet' },
    cod: { ta: 'காசு பணம் ஏற்று', en: 'Cash on Delivery' },
  };
  return labels[method]?.[language] || method;
}

export function getCategoryLabel(category: string, language: Language = 'ta'): string {
  const labels: Record<string, Record<Language, string>> = {
    spices: { ta: 'மளிகைப் பொருட்கள்', en: 'Spices' },
    pulses: { ta: 'பருப்பு வகைகள்', en: 'Pulses & Lentils' },
    rice: { ta: 'அரிசி வகைகள்', en: 'Rice Varieties' },
    flour: { ta: 'மாவு வகைகள்', en: 'Flour & Atta' },
    oil: { ta: 'எண்ணெய் வகைகள்', en: 'Oils' },
    snacks: { ta: 'தீனிகள்', en: 'Snacks' },
    beverages: { ta: 'பானங்கள்', en: 'Beverages' },
    'personal-care': { ta: 'தனிப்புறச் சுகாதாரம்', en: 'Personal Care' },
    household: { ta: 'வீட்டு பொருட்கள்', en: 'Household' },
    special: { ta: 'விசேஷ பொருட்கள்', en: 'Special Items' },
  };
  return labels[category]?.[language] || category;
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export function generateOrderNumber(): string {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `MB${year}${month}${day}${random}`;
}

export function validatePhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length === 10 && /^[6-9]\d{9}$/.test(cleaned);
}

export function validatePincode(pincode: string): boolean {
  return /^\d{6}$/.test(pincode);
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return phone;
}