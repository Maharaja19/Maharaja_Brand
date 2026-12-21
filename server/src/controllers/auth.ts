import { Request, Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import { UserModel, AdminUserModel } from '../models';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  AuthenticatedRequest,
} from '../middleware/auth';
import {
  adminLoginSchema,
  updateProfileSchema,
  addressSchema,
  updateAddressSchema,
  createCustomerSchema,
} from '../validators/schemas';
import { AppError } from '../middleware/errorHandler';
import { recordAuditLog } from '../services/audit';
import { normalizeIndianPhone } from '../utils/phone';
import { getSmsProvider } from '../services/sms';
import { env } from '../config/env';

const OTP_EXPIRY_MINUTES = 10;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_MAX_ATTEMPTS = 5;

function generateOTP(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashOtp(phone: string, otp: string): string {
  return crypto
    .createHmac('sha256', env.jwtSecret)
    .update(`${phone}:${otp}`)
    .digest('hex');
}

function sanitizeUser(user: Record<string, unknown>) {
  const addresses = ((user.addresses as Array<Record<string, unknown>>) || []).map(addr => ({
    id: addr._id ? String(addr._id) : undefined,
    type: addr.type,
    name: addr.name,
    phone: addr.phone,
    line1: addr.line1,
    line2: addr.line2,
    landmark: addr.landmark,
    city: addr.city,
    state: addr.state,
    pincode: addr.pincode,
    coordinates: addr.coordinates,
    isDefault: Boolean(addr.isDefault),
    createdAt: addr.createdAt,
  }));

  return {
    id: user.id ?? (user._id ? String(user._id) : undefined),
    phone: user.phone,
    name: user.name,
    email: user.email,
    language: user.language,
    addresses,
    isActive: Boolean(user.isActive),
    isVerified: Boolean(user.isVerified),
    createdByShop: Boolean(user.createdByShop),
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

export async function sendOTP(req: Request, res: Response): Promise<void> {
  const phone = normalizeIndianPhone(req.body?.phone);
  const smsProvider = getSmsProvider();

  if (!smsProvider.isConfigured()) {
    throw new AppError(
      503,
      'SMS_NOT_CONFIGURED',
      'SMS OTP provider is not configured. Configure SMS provider credentials before sending OTPs.'
    );
  }

  const now = new Date();
  const cooldownCutoff = new Date(now.getTime() - OTP_RESEND_COOLDOWN_SECONDS * 1000);
  const otp = generateOTP();
  const otpHash = hashOtp(phone, otp);
  const otpExpiresAt = new Date(now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000);

  // Atomically claim the cooldown slot BEFORE calling SMS provider to prevent concurrent double-sends
  const existing = await UserModel.findOne({ phone }).select('+otpLastSentAt').lean();
  if (existing && !existing.isActive) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'Account is disabled');
  }

  let claimed = null;
  if (existing) {
    claimed = await UserModel.findOneAndUpdate(
      {
        _id: existing._id,
        isActive: true,
        $or: [
          { otpLastSentAt: { $exists: false } },
          { otpLastSentAt: null },
          { otpLastSentAt: { $lte: cooldownCutoff } },
        ],
      },
      {
        $set: {
          otpHash,
          otpExpiresAt,
          otpAttempts: 0,
          otpLastSentAt: now,
        },
        $unset: { otp: '' },
      },
      { new: true }
    );

    if (!claimed) {
      const latest = await UserModel.findById(existing._id).select('+otpLastSentAt').lean();
      const elapsedMs = latest?.otpLastSentAt
        ? now.getTime() - new Date(latest.otpLastSentAt).getTime()
        : 0;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((OTP_RESEND_COOLDOWN_SECONDS * 1000 - elapsedMs) / 1000)
      );
      throw new AppError(
        429,
        'OTP_COOLDOWN',
        `Please wait ${retryAfterSeconds} seconds before requesting a new OTP`,
        { retryAfterSeconds }
      );
    }
  } else {
    try {
      claimed = await UserModel.create({
        phone,
        otpHash,
        otpExpiresAt,
        otpAttempts: 0,
        otpLastSentAt: now,
        isActive: true,
        isVerified: false,
      });
    } catch (err: unknown) {
      if (err && typeof err === 'object' && (err as { code?: number }).code === 11000) {
        throw new AppError(
          429,
          'OTP_COOLDOWN',
          `Please wait ${OTP_RESEND_COOLDOWN_SECONDS} seconds before requesting a new OTP`,
          { retryAfterSeconds: OTP_RESEND_COOLDOWN_SECONDS }
        );
      }
      throw err;
    }
  }

  try {
    await smsProvider.sendOtp(phone, otp);
  } catch (smsError) {
    // Release claimed OTP slot if SMS dispatch fails
    await UserModel.updateOne(
      { _id: claimed._id, otpHash },
      { $unset: { otpHash: '', otpExpiresAt: '', otpLastSentAt: '' } }
    );
    throw smsError;
  }

  // Never return OTPs in API responses or logs
  res.json({
    success: true,
    data: {
      message: 'OTP sent successfully',
      expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
      resendAfterSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    },
  });
}

export async function verifyOTP(req: Request, res: Response): Promise<void> {
  const phone = normalizeIndianPhone(req.body?.phone);
  const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';

  if (!/^\d{6}$/.test(otp)) {
    throw new AppError(400, 'INVALID_OTP', 'OTP must be 6 digits');
  }

  const user = await UserModel.findOne({ phone }).select('+otp +otpHash +otpExpiresAt +otpAttempts');

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  if (!user.isActive) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'Account is disabled');
  }

  const now = new Date();
  if (!user.otpExpiresAt || user.otpExpiresAt < now) {
    throw new AppError(400, 'OTP_EXPIRED', 'OTP has expired');
  }

  if ((user.otpAttempts ?? 0) >= OTP_MAX_ATTEMPTS) {
    await UserModel.updateOne(
      { _id: user._id },
      { $unset: { otp: '', otpHash: '', otpExpiresAt: '' } }
    );
    throw new AppError(429, 'OTP_MAX_ATTEMPTS', 'Maximum OTP verification attempts exceeded. Please request a new OTP.');
  }

  const candidateHash = hashOtp(phone, otp);
  const hashMatches = Boolean(
    user.otpHash &&
    Buffer.byteLength(user.otpHash, 'utf8') === Buffer.byteLength(candidateHash, 'utf8') &&
    crypto.timingSafeEqual(Buffer.from(user.otpHash, 'utf8'), Buffer.from(candidateHash, 'utf8'))
  );

  if (!hashMatches) {
    // Atomically increment attempt count so concurrent wrong guesses cannot bypass lockout
    const updated = await UserModel.findOneAndUpdate(
      { _id: user._id },
      { $inc: { otpAttempts: 1 } },
      { new: true, select: '+otpAttempts' }
    ).lean();

    if ((updated?.otpAttempts ?? OTP_MAX_ATTEMPTS) >= OTP_MAX_ATTEMPTS) {
      await UserModel.updateOne(
        { _id: user._id },
        { $unset: { otp: '', otpHash: '', otpExpiresAt: '' } }
      );
      throw new AppError(429, 'OTP_MAX_ATTEMPTS', 'Maximum OTP verification attempts exceeded. Please request a new OTP.');
    }
    throw new AppError(400, 'INVALID_OTP', 'Invalid OTP');
  }

  // Atomically consume the OTP so concurrent requests cannot replay the same code
  const consumed = await UserModel.findOneAndUpdate(
    {
      _id: user._id,
      isActive: true,
      otpHash: candidateHash,
      otpExpiresAt: { $gt: now },
      $or: [
        { otpAttempts: { $exists: false } },
        { otpAttempts: { $lt: OTP_MAX_ATTEMPTS } },
      ],
    },
    {
      $set: {
        otpAttempts: 0,
        isVerified: true,
        lastLoginAt: now,
      },
      $unset: { otp: '', otpHash: '', otpExpiresAt: '' },
    },
    { new: true }
  ).lean();

  if (!consumed) {
    throw new AppError(400, 'OTP_EXPIRED', 'OTP has expired or already been used');
  }

  const tokenVersion = (consumed as { tokenVersion?: number }).tokenVersion ?? 0;
  const userId = String(consumed._id);
  const accessToken = generateAccessToken({ id: userId, type: 'user', tokenVersion });
  const refreshToken = generateRefreshToken({ id: userId, type: 'user', tokenVersion });

  setAuthCookies(res, accessToken, refreshToken);

  await recordAuditLog({
    actorId: userId,
    actorRole: 'customer',
    action: 'auth.customer.login',
    resourceType: 'user',
    resourceId: userId,
    req,
  });

  res.json({
    success: true,
    data: {
      user: sanitizeUser(consumed as unknown as Record<string, unknown>),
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

  const tokenVersion = admin.tokenVersion ?? 0;
  const accessToken = generateAccessToken({ id: admin.id, type: 'admin', tokenVersion });
  const refreshToken = generateRefreshToken({ id: admin.id, type: 'admin', tokenVersion });

  setAuthCookies(res, accessToken, refreshToken);

  await recordAuditLog({
    actorId: admin.id,
    actorRole: 'admin',
    actorName: admin.name,
    action: 'auth.admin.login',
    resourceType: 'admin_user',
    resourceId: admin.id,
    metadata: { role: admin.role },
    req,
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
  const token = req.cookies?.refreshToken || req.body?.refreshToken;

  if (!token) {
    throw new AppError(401, 'REFRESH_TOKEN_REQUIRED', 'Refresh token is required');
  }

  const decoded = verifyRefreshToken(token);

  if (!decoded) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Invalid or expired refresh token');
  }

  let tokenVersion: number | undefined;
  if (decoded.type === 'user') {
    const user = await UserModel.findById(decoded.id).lean();
    if (!user || !user.isActive) {
      throw new AppError(401, 'USER_NOT_FOUND', 'User not found or inactive');
    }
    const dbTokenVersion = (user as { tokenVersion?: number }).tokenVersion ?? 0;
    if (dbTokenVersion !== (decoded.tokenVersion ?? 0)) {
      throw new AppError(401, 'TOKEN_REVOKED', 'Session has been revoked');
    }
    tokenVersion = dbTokenVersion;
  } else {
    const admin = await AdminUserModel.findById(decoded.id).lean();
    if (!admin || !admin.isActive) {
      throw new AppError(401, 'ADMIN_NOT_FOUND', 'Admin not found or inactive');
    }
    const dbTokenVersion = (admin as { tokenVersion?: number }).tokenVersion ?? 0;
    if (dbTokenVersion !== (decoded.tokenVersion ?? 0)) {
      throw new AppError(401, 'TOKEN_REVOKED', 'Session has been revoked');
    }
    tokenVersion = dbTokenVersion;
  }

  const payload = tokenVersion !== undefined
    ? { id: decoded.id, type: decoded.type, tokenVersion }
    : { id: decoded.id, type: decoded.type };

  const newAccessToken = generateAccessToken(payload);
  const newRefreshToken = generateRefreshToken(payload);

  setAuthCookies(res, newAccessToken, newRefreshToken);

  res.json({
    success: true,
    data: { accessToken: newAccessToken, refreshToken: newRefreshToken },
  });
}

export async function logout(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (req.user) {
    await UserModel.findByIdAndUpdate(req.user.id, { $inc: { tokenVersion: 1 } });
    await recordAuditLog({
      actorId: req.user.id,
      actorRole: 'customer',
      action: 'auth.customer.logout',
      resourceType: 'user',
      resourceId: req.user.id,
      req,
    });
  }

  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');

  res.json({
    success: true,
    data: { message: 'Logged out successfully' },
  });
}

export async function adminLogout(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (req.admin) {
    await AdminUserModel.findByIdAndUpdate(req.admin.id, { $inc: { tokenVersion: 1 } });
    await recordAuditLog({
      actorId: req.admin.id,
      actorRole: 'admin',
      actorName: req.admin.name,
      action: 'auth.admin.logout',
      resourceType: 'admin_user',
      resourceId: req.admin.id,
      req,
    });
  }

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

  const data = updateProfileSchema.parse(req.body);

  const user = await UserModel.findByIdAndUpdate(
    req.user.id,
    {
      $set: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.email !== undefined && { email: data.email }),
        ...(data.language !== undefined && { language: data.language }),
      },
    },
    { new: true, runValidators: true }
  ).lean();

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  res.json({
    success: true,
    data: sanitizeUser(user as unknown as Record<string, unknown>),
  });
}

// ---------- Customer Address CRUD ----------

export async function listAddresses(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const user = await UserModel.findById(req.user.id).lean();
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  res.json({
    success: true,
    data: sanitizeUser(user as unknown as Record<string, unknown>).addresses,
  });
}

export async function addAddress(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const data = addressSchema.parse({
    ...req.body,
    phone: normalizeIndianPhone(req.body?.phone),
  });

  const user = await UserModel.findById(req.user.id);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const shouldBeDefault = data.isDefault || user.addresses.length === 0;
  if (shouldBeDefault) {
    user.addresses.forEach(addr => { addr.isDefault = false; });
  }

  user.addresses.push({
    ...data,
    isDefault: shouldBeDefault,
    createdAt: new Date(),
  } as unknown as typeof user.addresses[0]);

  await user.save();

  res.status(201).json({
    success: true,
    data: sanitizeUser(user.toObject() as unknown as Record<string, unknown>),
  });
}

export async function updateAddress(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { addressId } = req.params;
  if (!Types.ObjectId.isValid(addressId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid address ID');
  }

  const parsedInput = { ...req.body };
  if (parsedInput.phone !== undefined) {
    parsedInput.phone = normalizeIndianPhone(parsedInput.phone);
  }
  const data = updateAddressSchema.parse(parsedInput);

  const user = await UserModel.findById(req.user.id);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const addr = user.addresses.find(a => a._id?.toString() === addressId);
  if (!addr) {
    throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Address not found');
  }

  if (data.isDefault) {
    user.addresses.forEach(a => { a.isDefault = false; });
  }

  Object.assign(addr, data);
  await user.save();

  res.json({
    success: true,
    data: sanitizeUser(user.toObject() as unknown as Record<string, unknown>),
  });
}

export async function deleteAddress(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { addressId } = req.params;
  if (!Types.ObjectId.isValid(addressId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid address ID');
  }

  const user = await UserModel.findById(req.user.id);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const idx = user.addresses.findIndex(a => a._id?.toString() === addressId);
  if (idx === -1) {
    throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Address not found');
  }

  const wasDefault = user.addresses[idx].isDefault;
  user.addresses.splice(idx, 1);

  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();

  res.json({
    success: true,
    data: sanitizeUser(user.toObject() as unknown as Record<string, unknown>),
  });
}

export async function setDefaultAddress(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { addressId } = req.params;
  if (!Types.ObjectId.isValid(addressId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid address ID');
  }

  const user = await UserModel.findById(req.user.id);
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  const target = user.addresses.find(a => a._id?.toString() === addressId);
  if (!target) {
    throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Address not found');
  }

  user.addresses.forEach(a => { a.isDefault = a._id?.toString() === addressId; });
  await user.save();

  res.json({
    success: true,
    data: sanitizeUser(user.toObject() as unknown as Record<string, unknown>),
  });
}

// ---------- Staff-Assisted Customer Management (Admin Only) ----------

export async function createCustomerByStaff(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.admin) {
    throw new AppError(401, 'UNAUTHORIZED', 'Admin authentication required');
  }

  const data = createCustomerSchema.parse(req.body);
  const phone = normalizeIndianPhone(data.phone);

  const existing = await UserModel.findOne({ phone }).lean();
  if (existing) {
    throw new AppError(409, 'CUSTOMER_EXISTS', 'A customer with this phone number already exists');
  }

  const addresses = data.address
    ? [{
        ...data.address,
        phone: normalizeIndianPhone(data.address.phone),
        isDefault: true,
        createdAt: new Date(),
      }]
    : [];

  // Staff-created customer records remain unverified until customer completes OTP verification
  const customer = await UserModel.create({
    phone,
    name: data.name,
    email: data.email,
    language: data.language,
    addresses,
    isActive: true,
    isVerified: false,
    createdByShop: true,
    createdByAdminId: req.admin.id,
  });

  res.status(201).json({
    success: true,
    data: sanitizeUser(customer.toObject() as unknown as Record<string, unknown>),
  });
}

export async function listCustomers(req: AuthenticatedRequest, res: Response): Promise<void> {
  const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 20));
  const skip = (page - 1) * limit;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const query: Record<string, unknown> = {};
  if (search) {
    const digits = search.replace(/\D/g, '');
    query.$or = [
      { name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
      ...(digits ? [{ phone: { $regex: digits } }] : []),
    ];
  }

  const [customers, total] = await Promise.all([
    UserModel.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    UserModel.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: customers.map(c => sanitizeUser(c as unknown as Record<string, unknown>)),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function getCustomerById(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid customer ID');
  }

  const customer = await UserModel.findById(id).lean();
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found');
  }

  res.json({
    success: true,
    data: sanitizeUser(customer as unknown as Record<string, unknown>),
  });
}
