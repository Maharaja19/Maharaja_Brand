import Razorpay from 'razorpay';
import crypto from 'crypto';
import { env } from '../config/env';
import { Money } from '@maharaja-brands/shared';

let razorpayInstance: Razorpay | null = null;

export function getRazorpayInstance(): Razorpay {
  if (!razorpayInstance) {
    if (!env.razorpay.keyId || !env.razorpay.keySecret) {
      throw new Error('Razorpay credentials not configured');
    }
    razorpayInstance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }
  return razorpayInstance;
}

export interface CreateOrderParams {
  amount: Money;
  receipt: string;
  notes?: Record<string, string>;
}

export interface RazorpayOrder {
  id: string;
  entity: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string;
  status: 'created' | 'attempted' | 'paid';
  attempts: number;
  created_at: number;
}

export async function createRazorpayOrder(params: CreateOrderParams): Promise<RazorpayOrder> {
  const razorpay = getRazorpayInstance();
  const order = await razorpay.orders.create({
    amount: Math.round(params.amount.amount * 100),
    currency: params.amount.currency,
    receipt: params.receipt,
    notes: params.notes,
  });
  return order as unknown as RazorpayOrder;
}

export interface VerifyPaymentParams {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export function verifyPaymentSignature(params: VerifyPaymentParams): boolean {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = params;
  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', env.razorpay.keySecret)
    .update(body)
    .digest('hex');
  return expectedSignature === razorpaySignature;
}

export interface RazorpayPayment {
  id: string;
  entity: string;
  amount: number;
  currency: string;
  status: string;
  order_id: string;
  method: string;
  captured: boolean;
  created_at: number;
}

export async function fetchPayment(paymentId: string): Promise<RazorpayPayment> {
  const razorpay = getRazorpayInstance();
  return razorpay.payments.fetch(paymentId) as unknown as RazorpayPayment;
}

export async function fetchOrder(orderId: string): Promise<RazorpayOrder> {
  const razorpay = getRazorpayInstance();
  return razorpay.orders.fetch(orderId) as unknown as RazorpayOrder;
}

export async function refundPayment(paymentId: string, amount?: number): Promise<{ id: string; status: string }> {
  const razorpay = getRazorpayInstance();
  return razorpay.payments.refund(paymentId, amount ? { amount: amount * 100 } : {}) as unknown as { id: string; status: string };
}

export function verifyWebhookSignature(payload: string, signature: string): boolean {
  const expectedSignature = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(payload)
    .digest('hex');
  return expectedSignature === signature;
}