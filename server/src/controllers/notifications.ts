import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { NotificationModel } from '../models';
import { AppError } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getNotifications(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const unreadOnly = req.query.unread === 'true';
  const skip = (page - 1) * limit;

  const query: Record<string, unknown> = { userId: new Types.ObjectId(req.user.id) };
  if (unreadOnly) query.isRead = false;

  const [notifications, total, unreadCount] = await Promise.all([
    NotificationModel.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    NotificationModel.countDocuments(query),
    NotificationModel.countDocuments({ userId: new Types.ObjectId(req.user.id), isRead: false }),
  ]);

  res.json({
    success: true,
    data: notifications,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit), unreadCount },
  });
}

export async function markAsRead(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid notification ID');
  }

  const notification = await NotificationModel.findOneAndUpdate(
    { _id: id, userId: new Types.ObjectId(req.user.id) },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  ).lean();

  if (!notification) {
    throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found');
  }

  res.json({ success: true, data: notification });
}

export async function markAllAsRead(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  await NotificationModel.updateMany(
    { userId: new Types.ObjectId(req.user.id), isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  res.json({ success: true, data: { message: 'All notifications marked as read' } });
}

export async function deleteNotification(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid notification ID');
  }

  const notification = await NotificationModel.findOneAndDelete({
    _id: id,
    userId: new Types.ObjectId(req.user.id),
  });

  if (!notification) {
    throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found');
  }

  res.json({ success: true, data: { message: 'Notification deleted' } });
}

// Admin function to create notifications
export async function createNotification(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { userId, type, title, message, data } = req.body;

  if (!userId || !type || !title || !message) {
    throw new AppError(400, 'MISSING_FIELDS', 'All fields are required');
  }

  if (!Types.ObjectId.isValid(userId)) {
    throw new AppError(400, 'INVALID_USER_ID', 'Invalid user ID');
  }

  const notification = await NotificationModel.create({
    userId: new Types.ObjectId(userId),
    type,
    title,
    message,
    data,
  });

  res.status(201).json({ success: true, data: notification });
}

export async function broadcastNotification(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { type, title, message, data, userIds } = req.body;

  if (!type || !title || !message) {
    throw new AppError(400, 'MISSING_FIELDS', 'Type, title, and message are required');
  }

  let targetUserIds = userIds;
  if (!targetUserIds || !Array.isArray(targetUserIds)) {
    // Broadcast to all active users
    const { UserModel } = await import('../models/index.js');
    const users = await UserModel.find({ isActive: true }).select('_id').lean();
    targetUserIds = users.map((u: { _id: Types.ObjectId }) => u._id.toHexString());
  }

  const notifications = targetUserIds.map((userId: string) => ({
    userId: new Types.ObjectId(userId),
    type,
    title,
    message,
    data,
  }));

  await NotificationModel.insertMany(notifications);

  res.json({
    success: true,
    data: { message: `Notification sent to ${notifications.length} users`, count: notifications.length },
  });
}