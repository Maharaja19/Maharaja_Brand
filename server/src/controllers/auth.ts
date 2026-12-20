import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { UserModel, AdminUserModel } from '../models';
import { generateAccessToken, generateRefreshToken, AuthenticatedRequest } from '../middleware/auth';
import { sendOtpSchema, verifyOtpSchema, adminLoginSchema } from '../validators/schemas';
import { AppError } from '../middleware/errorHandler';

const OTP_EXPIRY_MINUTES = 10;

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function sendOTP(req: Request, res: Response): Promise<void> {
  const { phone } = sendOtpSchema.parse(req.body);

  const otp = generateOTP();
  const otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  await UserModel.findOneAndUpdate(
    { phone },
    { $set: { otp, otpExpiresAt } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).select('+otp +otpExpiresAt').lean();

  const isDevelopment = process.env.NODE_ENV === 'development';

  res.json({
    success: true,
    data: {
      message: 'OTP sent successfully',
      ...(isDevelopment && { otp }),
    },
  });
}

export async function verifyOTP(req: Request, res: Response): Promise<void> {
  const { phone, otp } = verifyOtpSchema.parse(req.body);

  const user = await UserModel.findOne({ phone }).select('+otp +otpExpiresAt');

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  if (!user.otp || user.otp !== otp) {
    throw new AppError(400, 'INVALID_OTP', 'Invalid OTP');
  }

  if (user.otpExpiresAt && user.otpExpiresAt < new Date()) {
    throw new AppError(400, 'OTP_EXPIRED', 'OTP has expired');
  }

  user.otp = undefined;
  user.otpExpiresAt = undefined;
  user.isVerified = true;
  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = generateAccessToken({ id: user.id, type: 'user' });
  const refreshToken = generateRefreshToken({ id: user.id, type: 'user' });

  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        email: user.email,
        language: user.language,
        isVerified: user.isVerified,
      },
      accessToken,
      refreshToken,
    },
  });
}

export async function adminLogin(req: Request, res: Response): Promise<void> {
  const { username, password } = adminLoginSchema.parse(req.body);

  const admin = await AdminUserModel.findOne({
    $or: [{ username }, { email: username }],
  }).select('+passwordHash');

  if (!admin) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid username or password');
  }

  if (!admin.isActive) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'Account is disabled');
  }

  const isValid = await bcrypt.compare(password, admin.passwordHash);
  if (!isValid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid username or password');
  }

  admin.lastLoginAt = new Date();
  await admin.save();

  const accessToken = generateAccessToken({ id: admin.id, type: 'admin' });
  const refreshToken = generateRefreshToken({ id: admin.id, type: 'admin' });

  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });

  res.json({
    success: true,
    data: {
      admin: {
        id: admin.id,
        username: admin.username,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        permissions: admin.permissions,
      },
      accessToken,
      refreshToken,
    },
  });
}

export async function refreshToken(req: Request, res: Response): Promise<void> {
  const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;

  if (!refreshToken) {
    throw new AppError(401, 'REFRESH_TOKEN_REQUIRED', 'Refresh token is required');
  }

  const { verifyRefreshToken } = await import('../middleware/auth.js');
  const decoded = verifyRefreshToken(refreshToken);

  if (!decoded) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Invalid or expired refresh token');
  }

  let user;
  if (decoded.type === 'user') {
    user = await UserModel.findById(decoded.id).lean();
    if (!user || !user.isActive) {
      throw new AppError(401, 'USER_NOT_FOUND', 'User not found or inactive');
    }
  } else {
    user = await AdminUserModel.findById(decoded.id).lean();
    if (!user || !user.isActive) {
      throw new AppError(401, 'ADMIN_NOT_FOUND', 'Admin not found or inactive');
    }
  }

  const newAccessToken = generateAccessToken({ id: decoded.id, type: decoded.type });
  const newRefreshToken = generateRefreshToken({ id: decoded.id, type: decoded.type });

  res.cookie('accessToken', newAccessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.cookie('refreshToken', newRefreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });

  res.json({
    success: true,
    data: { accessToken: newAccessToken, refreshToken: newRefreshToken },
  });
}

export async function logout(req: Request, res: Response): Promise<void> {
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');

  res.json({
    success: true,
    data: { message: 'Logged out successfully' },
  });
}

export async function getCurrentUser(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  res.json({
    success: true,
    data: req.user,
  });
}

export async function updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { name, email, language } = req.body;

  const user = await UserModel.findByIdAndUpdate(
    req.user.id,
    {
      $set: {
        ...(name && { name }),
        ...(email && { email }),
        ...(language && { language }),
      },
    },
    { new: true }
  ).lean();

  res.json({
    success: true,
    data: user,
  });
}