import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

const rateLimitResponse = (message: string) => ({
  success: false,
  error: { code: 'RATE_LIMITED', message },
});

const skipInTest = () => process.env.NODE_ENV === 'test';

/**
 * Global limiter (skips payment webhook route so provider retries are never blocked
 * by the general user-oriented limiter).
 * Note: Uses in-memory store by default; configure a shared Redis store for multi-instance production.
 */
export const globalRateLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  message: rateLimitResponse('Too many requests, please try again later'),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path.startsWith('/api/orders/razorpay/webhook'),
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: rateLimitResponse('Too many login attempts, please try again later'),
});

export const otpSendRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: rateLimitResponse('Too many OTP requests, please try again later'),
});

export const otpVerifyRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: rateLimitResponse('Too many verification attempts, please try again later'),
});

export const paymentRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: rateLimitResponse('Too many payment or checkout requests, please try again later'),
});

/**
 * Higher-capacity limiter specifically for Razorpay webhook retries.
 */
export const webhookRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: rateLimitResponse('Webhook rate limit exceeded'),
});
