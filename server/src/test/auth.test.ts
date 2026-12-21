import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import authRoutes from '../routes/auth';
import { UserModel, AdminUserModel } from '../models';
import { generateAccessToken, generateRefreshToken } from '../middleware/auth';
import { errorHandler } from '../middleware/errorHandler';
import { setSmsProvider, resetSmsProvider } from '../services/sms';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRoutes);
app.use(errorHandler);

describe('Authentication', () => {
  let lastSentOtp = '';

  beforeEach(async () => {
    await UserModel.deleteMany({});
    await AdminUserModel.deleteMany({});
    lastSentOtp = '';

    setSmsProvider({
      name: 'mock-test',
      isConfigured: () => true,
      sendOtp: async (_phone, otp) => {
        lastSentOtp = otp;
        return { sent: true, provider: 'mock-test', messageId: 'msg_1' };
      },
    });
  });

  afterEach(() => {
    resetSmsProvider();
  });

  describe('POST /api/auth/send-otp', () => {
    it('should send OTP via provider without exposing OTP in response', async () => {
      const res = await request(app)
        .post('/api/auth/send-otp')
        .send({ phone: '9486611573' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.message).toBe('OTP sent successfully');
      expect(res.body.data.otp).toBeUndefined();
      expect(lastSentOtp).toMatch(/^\d{6}$/);
    });

    it('should reject invalid phone number', async () => {
      const res = await request(app)
        .post('/api/auth/send-otp')
        .send({ phone: '123' })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_PHONE');
    });

    it('should update existing user hashed OTP', async () => {
      await UserModel.create({
        phone: '9486611573',
        name: 'Test User',
        language: 'ta',
        isVerified: false,
      });

      const res = await request(app)
        .post('/api/auth/send-otp')
        .send({ phone: '9486611573' })
        .expect(200);

      expect(res.body.success).toBe(true);
      const user = await UserModel.findOne({ phone: '9486611573' }).select('+otp +otpHash');
      expect(user?.otp).toBeUndefined();
      expect(user?.otpHash).toBeDefined();
      expect(user?.otpHash).not.toBe(lastSentOtp);
    });
  });

  describe('POST /api/auth/verify-otp', () => {
    it('should verify correct OTP and return tokens', async () => {
      await request(app)
        .post('/api/auth/send-otp')
        .send({ phone: '9486611573' })
        .expect(200);

      const res = await request(app)
        .post('/api/auth/verify-otp')
        .send({ phone: '9486611573', otp: lastSentOtp })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toBeDefined();
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('should reject invalid OTP', async () => {
      await request(app)
        .post('/api/auth/send-otp')
        .send({ phone: '9486611573' })
        .expect(200);

      const wrongOtp = lastSentOtp === '000000' ? '111111' : '000000';
      const res = await request(app)
        .post('/api/auth/verify-otp')
        .send({ phone: '9486611573', otp: wrongOtp })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_OTP');
    });

    it('should reject OTP for non-existent user', async () => {
      const res = await request(app)
        .post('/api/auth/verify-otp')
        .send({ phone: '9999999999', otp: '123456' })
        .expect(404);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('USER_NOT_FOUND');
    });
  });

  describe('POST /api/auth/admin/login', () => {
    beforeEach(async () => {
      const passwordHash = await bcrypt.hash('admin123', 4);
      await AdminUserModel.create({
        username: 'admin',
        email: 'admin@test.com',
        name: 'Admin User',
        role: 'super-admin',
        permissions: ['orders:read'],
        isActive: true,
        passwordHash,
      });
    });

    it('should login admin with correct credentials', async () => {
      const res = await request(app)
        .post('/api/auth/admin/login')
        .send({ username: 'admin', password: 'admin123' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.admin).toBeDefined();
      expect(res.body.data.admin.username).toBe('admin');
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
    });

    it('should reject invalid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/admin/login')
        .send({ username: 'admin', password: 'wrongpassword' })
        .expect(401);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('should refresh access token with valid refresh token', async () => {
      const user = await UserModel.create({
        phone: '9486611573',
        name: 'Test User',
        language: 'ta',
        isVerified: true,
      });

      const refreshToken = generateRefreshToken({ id: user.id, type: 'user', tokenVersion: 0 });

      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
    });

    it('should reject invalid refresh token', async () => {
      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalid' })
        .expect(401);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INVALID_REFRESH_TOKEN');
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return current user with valid token', async () => {
      const user = await UserModel.create({
        phone: '9486611573',
        name: 'Test User',
        language: 'ta',
        isVerified: true,
      });

      const accessToken = generateAccessToken({ id: user.id, type: 'user', tokenVersion: 0 });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(user.id);
      expect(res.body.data.phone).toBe('9486611573');
    });

    it('should reject missing token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .expect(401);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });
});
