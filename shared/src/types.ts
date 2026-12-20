export type Language = 'ta' | 'en';

export type Currency = 'INR';

export interface Money {
  amount: number;
  currency: Currency;
}

export interface Price {
  regular: Money;
  sale?: Money;
  offerId?: string;
}

export interface ProductVariant {
  id: string;
  size: string;
  weight?: string;
  unit: 'g' | 'kg' | 'pcs' | 'ml' | 'l';
  price: Price;
  sku: string;
  barcode?: string;
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  isPrimary: boolean;
  sortOrder: number;
}

export type ProductCategory =
  | 'spices'
  | 'pulses'
  | 'rice'
  | 'flour'
  | 'oil'
  | 'snacks'
  | 'beverages'
  | 'personal-care'
  | 'household'
  | 'special';

export interface Product {
  id: string;
  name: Record<Language, string>;
  description: Record<Language, string>;
  category: ProductCategory;
  subCategory?: string;
  brand: string;
  variants: ProductVariant[];
  images: ProductImage[];
  tags: string[];
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
}

export interface Category {
  id: ProductCategory;
  name: Record<Language, string>;
  description: Record<Language, string>;
  image?: string;
  parentId?: ProductCategory;
  sortOrder: number;
  isActive: boolean;
}

export interface Address {
  id?: string;
  type: 'home' | 'work' | 'other';
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  isDefault: boolean;
  createdAt: Date;
}

export interface User {
  id: string;
  phone: string;
  name?: string;
  email?: string;
  language: Language;
  addresses: Address[];
  isActive: boolean;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
}

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  name: string;
  role: 'super-admin' | 'admin' | 'manager' | 'staff';
  permissions: Permission[];
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type Permission =
  | 'products:read'
  | 'products:write'
  | 'products:delete'
  | 'orders:read'
  | 'orders:write'
  | 'orders:verify-payment'
  | 'orders:contact-customer'
  | 'orders:verify-address'
  | 'orders:confirm'
  | 'orders:dispatch'
  | 'orders:deliver'
  | 'orders:cancel'
  | 'inventory:read'
  | 'inventory:write'
  | 'users:read'
  | 'users:write'
  | 'settings:read'
  | 'settings:write'
  | 'reports:read'
  | 'analytics:read';

export type OrderStatus =
  | 'pending'
  | 'payment_pending'
  | 'payment_verified'
  | 'customer_contacted'
  | 'address_verified'
  | 'confirmed'
  | 'preparing'
  | 'ready_for_dispatch'
  | 'dispatched'
  | 'out_for_delivery'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'refunded'
  | 'failed';

export type PaymentStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'refunded'
  | 'cancelled';

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'wallet' | 'cod';

export interface OrderItem {
  productId: string;
  productName: Record<Language, string>;
  variantId: string;
  variantSize: string;
  variantSku: string;
  quantity: number;
  unitPrice: Money;
  totalPrice: Money;
  image?: string;
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  timestamp: Date;
  actor: 'customer' | 'system' | 'admin';
  actorId?: string;
  actorName?: string;
  note?: string;
  metadata?: Record<string, unknown>;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userPhone: string;
  items: OrderItem[];
  subtotal: Money;
  discount: Money;
  deliveryCharge: Money;
  tax: Money;
  total: Money;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  utr?: string;
  status: OrderStatus;
  deliveryType: 'delivery' | 'pickup';
  deliveryAddress?: Address;
  pickupAddress?: Address;
  deliveryInstructions?: string;
  timeline: OrderTimelineEvent[];
  verification: {
    paymentVerified: boolean;
    paymentVerifiedAt?: Date;
    paymentVerifiedBy?: string;
    customerContacted: boolean;
    customerContactedAt?: Date;
    customerContactedBy?: string;
    addressVerified: boolean;
    addressVerifiedAt?: Date;
    addressVerifiedBy?: string;
  };
  confirmedAt?: Date;
  confirmedBy?: string;
  dispatchedAt?: Date;
  dispatchedBy?: string;
  deliveredAt?: Date;
  deliveredBy?: string;
  cancelledAt?: Date;
  cancelledBy?: string;
  cancellationReason?: string;
  refundAmount?: Money;
  refundAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
  addedAt: Date;
}

export interface Cart {
  userId: string;
  items: CartItem[];
  updatedAt: Date;
}

export interface InventoryMovement {
  id: string;
  productId: string;
  variantId: string;
  type: 'in' | 'out' | 'adjustment' | 'return' | 'waste';
  quantity: number;
  reason: string;
  referenceType?: 'order' | 'purchase' | 'adjustment' | 'return';
  referenceId?: string;
  performedBy: string;
  performedAt: Date;
  batchNumber?: string;
  expiryDate?: Date;
}

export interface StockLevel {
  productId: string;
  variantId: string;
  available: number;
  reserved: number;
  total: number;
  lastUpdated: Date;
}

export interface DeliverySettings {
  enabled: boolean;
  charge: Money;
  minimumOrder: Money;
  freeDeliveryAbove?: Money;
  serviceablePincodes: string[];
  estimatedDays: number;
  cutoffTime: string;
}

export interface PickupSettings {
  enabled: boolean;
  address: Address;
  instructions: Record<Language, string>;
  hours: {
    open: string;
    close: string;
  };
  days: number[];
}

export interface ShopSettings {
  name: Record<Language, string>;
  tagline: Record<Language, string>;
  owner: string;
  phone: string;
  email: string;
  address: Address;
  gstin?: string;
  pan?: string;
  logo: string;
  favicon?: string;
  primaryColor: string;
  secondaryColor: string;
  currency: Currency;
  language: Language;
  timezone: string;
  delivery: DeliverySettings;
  pickup: PickupSettings;
  razorpay: {
    keyId: string;
    keySecret: string;
    webhookSecret: string;
    testMode: boolean;
  };
  cloudinary: {
    cloudName: string;
    apiKey: string;
    apiSecret: string;
  };
  gemini: {
    apiKey: string;
  };
  maintenanceMode: boolean;
  maintenanceMessage: Record<Language, string>;
}

export interface Offer {
  id: string;
  name: Record<Language, string>;
  description: Record<Language, string>;
  type: 'percentage' | 'fixed' | 'bogo' | 'bundle';
  value: number;
  applicableProducts: string[];
  applicableCategories: ProductCategory[];
  minOrderAmount?: Money;
  maxDiscount?: Money;
  startDate: Date;
  endDate: Date;
  usageLimit?: number;
  usageCount: number;
  isActive: boolean;
  code?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Coupon {
  id: string;
  code: string;
  name: Record<Language, string>;
  description: Record<Language, string>;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount?: Money;
  maxDiscount?: Money;
  applicableProducts: string[];
  applicableCategories: ProductCategory[];
  usageLimit: number;
  usageCount: number;
  userLimit: number;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'order' | 'payment' | 'delivery' | 'promo' | 'system';
  title: Record<Language, string>;
  message: Record<Language, string>;
  data?: Record<string, unknown>;
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title: Record<Language, string>;
  comment: Record<Language, string>;
  images: string[];
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AIChatMessage {
  id: string;
  sessionId: string;
  userId?: string;
  role: 'user' | 'assistant';
  content: string;
  language: Language;
  metadata?: {
    productIds?: string[];
    intent?: string;
    action?: string;
  };
  createdAt: Date;
}

export interface AIChatSession {
  id: string;
  userId?: string;
  language: Language;
  messages: AIChatMessage[];
  context?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SearchFilters {
  query?: string;
  category?: ProductCategory;
  subCategory?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  tags?: string[];
  sortBy?: 'name' | 'price' | 'newest' | 'popular' | 'rating';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface OrderFilters {
  status?: OrderStatus[];
  paymentStatus?: PaymentStatus[];
  userId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  minAmount?: number;
  maxAmount?: number;
  deliveryType?: 'delivery' | 'pickup';
  page?: number;
  limit?: number;
}

export interface InventoryFilters {
  productId?: string;
  variantId?: string;
  lowStock?: boolean;
  outOfStock?: boolean;
  category?: ProductCategory;
  page?: number;
  limit?: number;
}