import { Request, Response } from 'express';
import { ShopSettingsModel } from '../models';
import { shopSettingsSchema, deliverySettingsSchema, pickupSettingsSchema } from '../validators/schemas';
import { AppError } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getPublicSettings(req: Request, res: Response): Promise<void> {
  const settings = await ShopSettingsModel.findOne().lean();

  if (!settings) {
    throw new AppError(404, 'SETTINGS_NOT_FOUND', 'Shop settings not configured');
  }

  const publicSettings = {
    name: settings.name,
    tagline: settings.tagline,
    owner: settings.owner,
    phone: settings.phone,
    email: settings.email,
    address: settings.address,
    logo: settings.logo,
    favicon: settings.favicon,
    primaryColor: settings.primaryColor,
    secondaryColor: settings.secondaryColor,
    currency: settings.currency,
    language: settings.language,
    timezone: settings.timezone,
    delivery: {
      enabled: settings.delivery.enabled,
      charge: settings.delivery.charge,
      minimumOrder: settings.delivery.minimumOrder,
      freeDeliveryAbove: settings.delivery.freeDeliveryAbove,
      estimatedDays: settings.delivery.estimatedDays,
    },
    pickup: {
      enabled: settings.pickup.enabled,
      address: settings.pickup.address,
      instructions: settings.pickup.instructions,
      hours: settings.pickup.hours,
    },
    maintenanceMode: settings.maintenanceMode,
    maintenanceMessage: settings.maintenanceMessage,
  };

  res.json({
    success: true,
    data: publicSettings,
  });
}

import { IShopSettings } from '../models/Settings';

function sanitizeAdminSettings(settings: IShopSettings | Record<string, unknown>) {
  const s = (typeof (settings as IShopSettings).toObject === 'function'
    ? (settings as IShopSettings).toObject()
    : settings) as Record<string, unknown>;

  const razorpay = (s.razorpay || {}) as Record<string, unknown>;
  const cloudinary = (s.cloudinary || {}) as Record<string, unknown>;
  const gemini = (s.gemini || {}) as Record<string, unknown>;

  return {
    id: s.id ?? (s._id ? String(s._id) : undefined),
    name: s.name,
    tagline: s.tagline,
    owner: s.owner,
    phone: s.phone,
    email: s.email,
    address: s.address,
    gstin: s.gstin,
    pan: s.pan,
    logo: s.logo,
    favicon: s.favicon,
    primaryColor: s.primaryColor,
    secondaryColor: s.secondaryColor,
    currency: s.currency,
    language: s.language,
    timezone: s.timezone,
    delivery: s.delivery,
    pickup: s.pickup,
    maintenanceMode: s.maintenanceMode,
    maintenanceMessage: s.maintenanceMessage,
    integrations: {
      razorpayTestMode: Boolean(razorpay.testMode),
      razorpayConfigured: Boolean(razorpay.keyId),
      cloudinaryConfigured: Boolean(cloudinary.cloudName),
      geminiConfigured: Boolean(gemini.apiKey),
    },
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

export async function getAdminSettings(req: AuthenticatedRequest, res: Response): Promise<void> {
  const settings = await ShopSettingsModel.findOne().lean();

  if (!settings) {
    throw new AppError(404, 'SETTINGS_NOT_FOUND', 'Shop settings not configured');
  }

  res.json({
    success: true,
    data: sanitizeAdminSettings(settings),
  });
}

export async function updateSettings(req: AuthenticatedRequest, res: Response): Promise<void> {
  const data = shopSettingsSchema.parse(req.body);

  let settings = await ShopSettingsModel.findOne();

  if (!settings) {
    settings = await ShopSettingsModel.create({
      ...data,
      razorpay: {
        keyId: process.env.RAZORPAY_KEY_ID || '',
        keySecret: process.env.RAZORPAY_KEY_SECRET || '',
        webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
        testMode: process.env.RAZORPAY_TEST_MODE !== 'false',
      },
      cloudinary: {
        cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
        apiKey: process.env.CLOUDINARY_API_KEY || '',
        apiSecret: process.env.CLOUDINARY_API_SECRET || '',
      },
      gemini: {
        apiKey: process.env.GEMINI_API_KEY || '',
      },
    });
  } else {
    Object.assign(settings, data);
    await settings.save();
  }

  res.json({
    success: true,
    data: sanitizeAdminSettings(settings),
  });
}

export async function updateDeliverySettings(req: AuthenticatedRequest, res: Response): Promise<void> {
  const data = deliverySettingsSchema.parse(req.body);

  let settings = await ShopSettingsModel.findOne();
  if (!settings) {
    throw new AppError(404, 'SETTINGS_NOT_FOUND', 'Shop settings not configured');
  }

  settings.delivery = data;
  await settings.save();

  res.json({
    success: true,
    data: settings.delivery,
  });
}

export async function updatePickupSettings(req: AuthenticatedRequest, res: Response): Promise<void> {
  const data = pickupSettingsSchema.parse(req.body);

  let settings = await ShopSettingsModel.findOne();
  if (!settings) {
    throw new AppError(404, 'SETTINGS_NOT_FOUND', 'Shop settings not configured');
  }

  const address = {
    ...data.address,
    createdAt: data.address.createdAt || new Date(),
  };

  settings.pickup = {
    ...data,
    address,
  };
  await settings.save();

  res.json({
    success: true,
    data: settings.pickup,
  });
}

export async function toggleMaintenanceMode(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { enabled, message } = req.body;

  let settings = await ShopSettingsModel.findOne();
  if (!settings) {
    throw new AppError(404, 'SETTINGS_NOT_FOUND', 'Shop settings not configured');
  }

  settings.maintenanceMode = enabled;
  if (message) {
    settings.maintenanceMessage = message;
  }
  await settings.save();

  res.json({
    success: true,
    data: { maintenanceMode: settings.maintenanceMode, maintenanceMessage: settings.maintenanceMessage },
  });
}