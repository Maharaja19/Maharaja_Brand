import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UserModel, AdminUserModel } from '../models';
import { User, AdminUser, Permission } from '@maharaja-brands/shared';

export interface AuthenticatedRequest extends Request {
  user?: User;
  admin?: AdminUser;
}

export interface TokenPayload {
  id: string;
  type: 'user' | 'admin';
  tokenVersion?: number;
  iat?: number;
  exp?: number;
}

export function generateAccessToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] });
}

export function generateRefreshToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, env.jwtRefreshSecret, { expiresIn: env.jwtRefreshExpiresIn as jwt.SignOptions['expiresIn'] });
}

export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, env.jwtSecret) as TokenPayload;
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, env.jwtRefreshSecret) as TokenPayload;
  } catch {
    return null;
  }
}

function toUser(doc: Record<string, unknown>): User {
  return {
    id: (doc._id as { toHexString: () => string }).toHexString(),
    phone: doc.phone as string,
    name: doc.name as string,
    email: doc.email as string,
    language: doc.language as 'ta' | 'en',
    addresses: (doc.addresses as Array<Record<string, unknown>> || []).map(addr => ({
      id: addr._id ? String(addr._id) : undefined,
      type: addr.type as 'home' | 'work' | 'other',
      name: addr.name as string,
      phone: addr.phone as string,
      line1: addr.line1 as string,
      line2: addr.line2 as string,
      landmark: addr.landmark as string,
      city: addr.city as string,
      state: addr.state as string,
      pincode: addr.pincode as string,
      coordinates: addr.coordinates as { lat: number; lng: number } | undefined,
      isDefault: addr.isDefault as boolean,
      createdAt: addr.createdAt as Date,
    })),
    isActive: doc.isActive as boolean,
    isVerified: doc.isVerified as boolean,
    createdAt: doc.createdAt as Date,
    updatedAt: doc.updatedAt as Date,
    lastLoginAt: doc.lastLoginAt as Date | undefined,
  };
}

function toAdmin(doc: Record<string, unknown>): AdminUser {
  return {
    id: (doc._id as { toHexString: () => string }).toHexString(),
    username: doc.username as string,
    email: doc.email as string,
    name: doc.name as string,
    role: doc.role as 'super-admin' | 'admin' | 'manager' | 'staff',
    permissions: doc.permissions as Permission[],
    isActive: doc.isActive as boolean,
    lastLoginAt: doc.lastLoginAt as Date | undefined,
    createdAt: doc.createdAt as Date,
    updatedAt: doc.updatedAt as Date,
  };
}

export async function authenticateUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : req.cookies?.accessToken;

    if (!token) {
      res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'No token provided' } });
      return;
    }

    const decoded = verifyAccessToken(token);

    if (!decoded || decoded.type !== 'user') {
      res.status(401).json({ success: false, error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' } });
      return;
    }

    const user = await UserModel.findById(decoded.id).lean();
    if (!user || !user.isActive) {
      res.status(401).json({ success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found or inactive' } });
      return;
    }

    const dbTokenVersion = (user as { tokenVersion?: number }).tokenVersion ?? 0;
    const jwtTokenVersion = decoded.tokenVersion ?? 0;
    if (dbTokenVersion !== jwtTokenVersion) {
      res.status(401).json({ success: false, error: { code: 'TOKEN_REVOKED', message: 'Session has been revoked' } });
      return;
    }

    req.user = toUser(user);
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ success: false, error: { code: 'AUTH_ERROR', message: 'Authentication failed' } });
  }
}

export async function authenticateAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : req.cookies?.accessToken;

    if (!token) {
      res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'No token provided' } });
      return;
    }

    const decoded = verifyAccessToken(token);

    if (!decoded || decoded.type !== 'admin') {
      res.status(401).json({ success: false, error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' } });
      return;
    }

    const admin = await AdminUserModel.findById(decoded.id).lean();
    if (!admin || !admin.isActive) {
      res.status(401).json({ success: false, error: { code: 'ADMIN_NOT_FOUND', message: 'Admin not found or inactive' } });
      return;
    }

    const dbTokenVersion = (admin as { tokenVersion?: number }).tokenVersion ?? 0;
    const jwtTokenVersion = decoded.tokenVersion ?? 0;
    if (dbTokenVersion !== jwtTokenVersion) {
      res.status(401).json({ success: false, error: { code: 'TOKEN_REVOKED', message: 'Session has been revoked' } });
      return;
    }

    req.admin = toAdmin(admin);
    next();
  } catch (error) {
    console.error('Admin auth middleware error:', error);
    res.status(500).json({ success: false, error: { code: 'AUTH_ERROR', message: 'Authentication failed' } });
  }
}

export function requirePermission(...permissions: Permission[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.admin) {
      res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Admin authentication required' } });
      return;
    }

    const hasPermission = permissions.every(p => req.admin!.permissions.includes(p));
    if (!hasPermission) {
      res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Insufficient permissions' } });
      return;
    }

    next();
  };
}

export function requireOwner(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.admin) {
    res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Admin authentication required' } });
    return;
  }

  if (req.admin.role !== 'super-admin') {
    res.status(403).json({ success: false, error: { code: 'OWNER_ONLY', message: 'Only the business owner can perform this action' } });
    return;
  }

  next();
}

export function optionalAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyAccessToken(token);

  if (decoded?.type === 'user') {
    UserModel.findById(decoded.id).lean().then(user => {
      if (user && user.isActive) req.user = toUser(user);
      next();
    }).catch(() => next());
  } else if (decoded?.type === 'admin') {
    AdminUserModel.findById(decoded.id).lean().then(admin => {
      if (admin && admin.isActive) req.admin = toAdmin(admin);
      next();
    }).catch(() => next());
  } else {
    next();
  }
}