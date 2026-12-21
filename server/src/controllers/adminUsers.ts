import { Request, Response } from 'express';
import { Types } from 'mongoose';
import bcrypt from 'bcryptjs';
import { AdminUserModel } from '../models';
import { AppError } from '../middleware/errorHandler';
import { recordAuditLog } from '../services/audit';
import { AuthenticatedRequest } from '../middleware/auth';
import { PERMISSIONS, ROLE_PERMISSIONS } from '@maharaja-brands/shared';
import { APPROVED_ROLE_PERMISSIONS } from '../config/roles';

export async function getAdminUsers(req: AuthenticatedRequest, res: Response): Promise<void> {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;

  const [admins, total] = await Promise.all([
    AdminUserModel.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AdminUserModel.countDocuments(),
  ]);

  res.json({
    success: true,
    data: admins,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function getAdminUserById(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid admin ID');
  }

  const admin = await AdminUserModel.findById(id).lean();
  if (!admin) {
    throw new AppError(404, 'ADMIN_NOT_FOUND', 'Admin not found');
  }

  res.json({ success: true, data: admin });
}

export async function createAdminUser(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { username, email, password, name, role = 'staff' } = req.body;

  if (!username || !email || !password || !name) {
    throw new AppError(400, 'MISSING_FIELDS', 'All fields are required');
  }

  const existing = await AdminUserModel.findOne({ $or: [{ username }, { email }] });
  if (existing) {
    throw new AppError(409, 'DUPLICATE_ADMIN', 'Username or email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const permissions = APPROVED_ROLE_PERMISSIONS[role as keyof typeof APPROVED_ROLE_PERMISSIONS] || APPROVED_ROLE_PERMISSIONS.staff;

  const admin = await AdminUserModel.create({
    username: username.toLowerCase(),
    email: email.toLowerCase(),
    passwordHash,
    name,
    role,
    permissions,
    isActive: true,
  });

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: 'admin_user.create',
    resourceType: 'admin_user',
    resourceId: admin.id,
    metadata: { role: admin.role, username: admin.username },
    req,
  });

  res.status(201).json({ success: true, data: admin });
}

export async function updateAdminUser(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { name, email, role, isActive, permissions } = req.body;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid admin ID');
  }

  // Prevent self-demotion
  if (id === req.admin!.id && role && role !== req.admin!.role) {
    throw new AppError(400, 'SELF_DEMOTION', 'Cannot change your own role');
  }

  // Prevent self-deactivation
  if (id === req.admin!.id && isActive === false) {
    throw new AppError(400, 'SELF_DEACTIVATION', 'Cannot deactivate yourself');
  }

  const admin = await AdminUserModel.findByIdAndUpdate(
    id,
    {
      $set: {
        ...(name && { name }),
        ...(email && { email: email.toLowerCase() }),
        ...(role && { role, permissions: APPROVED_ROLE_PERMISSIONS[role as keyof typeof APPROVED_ROLE_PERMISSIONS] || permissions }),
        ...(typeof isActive === 'boolean' && { isActive }),
        ...(permissions && { permissions }),
      },
    },
    { new: true, runValidators: true }
  ).lean();

  if (!admin) {
    throw new AppError(404, 'ADMIN_NOT_FOUND', 'Admin not found');
  }

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: 'admin_user.update',
    resourceType: 'admin_user',
    resourceId: id,
    metadata: { role, isActive },
    req,
  });

  res.json({ success: true, data: admin });
}

export async function deleteAdminUser(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid admin ID');
  }

  // Prevent self-deletion
  if (id === req.admin!.id) {
    throw new AppError(400, 'SELF_DELETION', 'Cannot delete yourself');
  }

  const admin = await AdminUserModel.findByIdAndDelete(id);
  if (!admin) {
    throw new AppError(404, 'ADMIN_NOT_FOUND', 'Admin not found');
  }

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: 'admin_user.delete',
    resourceType: 'admin_user',
    resourceId: id,
    req,
  });

  res.json({ success: true, data: { message: 'Admin user deleted' } });
}

export async function resetAdminPassword(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const { newPassword } = req.body;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid admin ID');
  }

  if (!newPassword || newPassword.length < 6) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Password must be at least 6 characters');
  }

  const admin = await AdminUserModel.findById(id);
  if (!admin) {
    throw new AppError(404, 'ADMIN_NOT_FOUND', 'Admin not found');
  }

  admin.passwordHash = await bcrypt.hash(newPassword, 12);
  await admin.save();

  await recordAuditLog({
    actorId: req.admin!.id,
    actorRole: 'admin',
    actorName: req.admin!.name,
    action: 'admin_user.reset_password',
    resourceType: 'admin_user',
    resourceId: id,
    req,
  });

  res.json({ success: true, data: { message: 'Password reset successful' } });
}

export async function getPermissions(req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({
    success: true,
    data: {
      all: PERMISSIONS,
      byRole: APPROVED_ROLE_PERMISSIONS,
    },
  });
}