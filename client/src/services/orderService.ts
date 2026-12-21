import api from './api';
import type { Order, OrderStatus, PaymentStatus } from '@maharaja-brands/shared';

export interface PackagingSelectionPayload {
  requestedTotalValue: number;
  requestedUnit: 'g' | 'kg' | 'ml' | 'l' | 'pcs';
  breakdown: Array<{ size: string; packetCount: number }>;
}

export interface PlaceOrderData {
  items: Array<{
    productId: string;
    variantId: string;
    quantity: number;
    packaging?: PackagingSelectionPayload;
  }>;
  deliveryType: 'delivery' | 'pickup';
  deliveryAddress?: {
    type: 'home' | 'work' | 'other';
    name: string;
    phone: string;
    line1: string;
    line2?: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
    coordinates?: { lat: number; lng: number };
  };
  pickupAddress?: {
    type: 'home' | 'work' | 'other';
    name: string;
    phone: string;
    line1: string;
    line2?: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
  };
  deliveryInstructions?: string;
  paymentMethod: 'upi' | 'card' | 'netbanking' | 'wallet' | 'cod';
  razorpayOrderId?: string;
}

export interface CreateRazorpayOrderData {
  orderId?: string;
  items?: Array<{
    productId: string;
    variantId: string;
    quantity: number;
    packaging?: PackagingSelectionPayload;
  }>;
  receipt?: string;
  notes?: Record<string, string>;
}

export interface VerifyPaymentData {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export interface OrderFilters {
  status?: OrderStatus[];
  paymentStatus?: PaymentStatus[];
  userId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedOrders {
  data: Order[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const orderService = {
  async createRazorpayOrder(data: CreateRazorpayOrderData) {
    const response = await api.post('/orders/razorpay/create', data);
    return response.data.data;
  },

  async verifyRazorpayPayment(data: VerifyPaymentData) {
    const response = await api.post('/orders/razorpay/verify', data);
    return response.data;
  },

  async placeOrder(data: PlaceOrderData): Promise<Order> {
    const response = await api.post('/orders', data);
    return response.data.data;
  },

  async getMyOrders(page = 1, limit = 20): Promise<PaginatedOrders> {
    const response = await api.get(`/orders?page=${page}&limit=${limit}`);
    return {
      data: response.data.data,
      meta: response.data.meta,
    };
  },

  async getOrderById(id: string): Promise<Order> {
    const response = await api.get(`/orders/${id}`);
    return response.data.data;
  },

  async cancelOrder(id: string, reason: string) {
    const response = await api.delete(`/orders/${id}`, { data: { reason } });
    return response.data;
  },

  async requestModification(id: string, message: string): Promise<Order> {
    const response = await api.post(`/orders/${id}/modification-request`, { message });
    return response.data.data;
  },
};

export default orderService;