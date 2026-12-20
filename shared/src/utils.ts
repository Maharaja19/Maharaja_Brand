import { Money, Language, ProductVariant, OrderStatus, PaymentStatus } from './types';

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

export function parsePrice(priceString: string): number {
  const cleaned = priceString.replace(/[^\d.]/g, '');
  return parseFloat(cleaned) || 0;
}

export function calculateDiscount(regularPrice: number, salePrice: number): number {
  if (regularPrice <= 0) return 0;
  return Math.round(((regularPrice - salePrice) / regularPrice) * 100);
}

export function getEffectivePrice(variant: ProductVariant): Money {
  return variant.price.sale || variant.price.regular;
}

export function isInStock(variant: ProductVariant, quantity: number = 1): boolean {
  return variant.isActive && variant.stock >= quantity;
}

export function getStockStatus(variant: ProductVariant): 'in-stock' | 'low-stock' | 'out-of-stock' {
  if (!variant.isActive || variant.stock <= 0) return 'out-of-stock';
  if (variant.stock <= variant.lowStockThreshold) return 'low-stock';
  return 'in-stock';
}

export function generateOrderNumber(): string {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `MB${year}${month}${day}${random}`;
}

export function generateSKU(category: string, name: string, size: string): string {
  const catCode = category.substring(0, 3).toUpperCase();
  const nameCode = name.replace(/\s+/g, '').substring(0, 4).toUpperCase();
  const sizeCode = size.replace(/\s+/g, '').toUpperCase();
  const random = Math.random().toString(36).substring(2, 4).toUpperCase();
  return `${catCode}-${nameCode}-${sizeCode}-${random}`;
}

export function validatePhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length === 10 && /^[6-9]\d{9}$/.test(cleaned);
}

export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return phone;
}

export function validatePincode(pincode: string): boolean {
  return /^\d{6}$/.test(pincode);
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function sanitizeString(str: string): string {
  return str.trim().replace(/[<>\"'&]/g, '');
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getOrderStatusColor(status: OrderStatus): string {
  const colors: Record<OrderStatus, string> = {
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

export function getPaymentStatusColor(status: PaymentStatus): string {
  const colors: Record<PaymentStatus, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    processing: 'bg-blue-100 text-blue-800',
    completed: 'bg-green-100 text-green-800',
    failed: 'bg-red-100 text-red-800',
    refunded: 'bg-gray-100 text-gray-800',
    cancelled: 'bg-red-100 text-red-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}

export function canTransitionOrderStatus(
  currentStatus: OrderStatus,
  newStatus: OrderStatus,
  verification: { paymentVerified: boolean; customerContacted: boolean; addressVerified: boolean }
): boolean {
  const validTransitions: Record<OrderStatus, OrderStatus[]> = {
    pending: ['payment_pending', 'cancelled'],
    payment_pending: ['payment_verified', 'failed', 'cancelled'],
    payment_verified: verification.customerContacted ? ['customer_contacted'] : [],
    customer_contacted: verification.addressVerified ? ['address_verified'] : [],
    address_verified: ['confirmed', 'cancelled'],
    confirmed: ['preparing', 'cancelled'],
    preparing: ['ready_for_dispatch', 'cancelled'],
    ready_for_dispatch: ['dispatched', 'cancelled'],
    dispatched: ['out_for_delivery', 'cancelled'],
    out_for_delivery: ['delivered', 'cancelled'],
    delivered: ['completed', 'refunded'],
    completed: ['refunded'],
    cancelled: [],
    refunded: [],
    failed: ['cancelled'],
  };

  return validTransitions[currentStatus]?.includes(newStatus) ?? false;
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

export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export function pick<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[]
): Pick<T, K> {
  const result = {} as Pick<T, K>;
  keys.forEach((key) => {
    if (key in obj) result[key] = obj[key];
  });
  return result;
}

export function omit<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  keys: K[]
): Omit<T, K> {
  const result = { ...obj };
  keys.forEach((key) => delete result[key]);
  return result;
}

export function groupBy<T>(array: T[], key: keyof T | ((item: T) => string)): Record<string, T[]> {
  return array.reduce((groups, item) => {
    const groupKey = typeof key === 'function' ? key(item) : String(item[key]);
    if (!groups[groupKey]) groups[groupKey] = [];
    groups[groupKey].push(item);
    return groups;
  }, {} as Record<string, T[]>);
}

export function sortBy<T>(array: T[], key: keyof T | ((item: T) => string | number | Date), order: 'asc' | 'desc' = 'asc'): T[] {
  return [...array].sort((a, b) => {
    const aVal = typeof key === 'function' ? key(a) : a[key];
    const bVal = typeof key === 'function' ? key(b) : b[key];
    const aStr = String(aVal);
    const bStr = String(bVal);
    if (aStr < bStr) return order === 'asc' ? -1 : 1;
    if (aStr > bStr) return order === 'asc' ? 1 : -1;
    return 0;
  });
}

export function formatDate(date: Date | string, language: Language = 'ta', options?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const defaultOptions: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  };
  return d.toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-IN', defaultOptions);
}

export function formatDateTime(date: Date | string, language: Language = 'ta'): string {
  return formatDate(date, language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(date: Date | string, language: Language = 'ta'): string {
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

export function isValidObjectId(id: string): boolean {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}