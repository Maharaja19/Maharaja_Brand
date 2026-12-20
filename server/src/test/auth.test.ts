import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import authRoutes from '../routes/auth';
import { UserModel } from '../models';
import { generateAccessToken, generateRefreshToken } from '../middleware/auth';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRoutes);

describe('Authentication', () => {
  beforeEach(async () => {
    await UserModel.deleteMany({});
  });

  describe('POST /api/auth/send-otp', () => {
    it('should send OTP to valid phone number', async () => {
      const res = await request(app)
        .post('/api/auth/send-otp')
        .send({ phone: '9486611573' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.message).toBe('OTP sent successfully');
      expect(res.body.data.otp).toBeDefined();
      expect(res.body.data.otp).toHaveLength(6);
    });

    it('should reject invalid phone number', async () => {
      const res = await request(app)
        .post('/api/auth/send-otp')
        .send({ phone: '123' })
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should update existing user OTP', async () => {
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
      const user = await UserModel.findOne({ phone: '9486611573' }).select('+otp');
      expect(user?.otp).toBeDefined();
    });
  });

  describe('POST /api/auth/verify-otp', () => {
    it('should verify correct OTP and return tokens', async () => {
      await request(app)
        .post('/api/auth/send-otp')
        .send({ phone: '9486611573' });

      const sendRes = await request(app)
        .post('/api/auth/send-otp')
        .send({ phone: '9486611573' });
      const otp = sendRes.body.data.otp;

      const res = await request(app)
        .post('/api/auth/verify-otp')
        .send({ phone: '9486611573', otp })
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
        .send({ phone: '9486611573' });

      const res = await request(app)
        .post('/api/auth/verify-otp')
        .send({ phone: '9486611573', otp: '000000' })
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
        .send({ username: 'admin', password: 'wrong' })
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

      const refreshToken = generateRefreshToken({ id: user.id, type: 'user' });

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

      const accessToken = generateAccessToken({ id: user.id, type: 'user' });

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