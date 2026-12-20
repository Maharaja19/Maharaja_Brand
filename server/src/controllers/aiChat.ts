import { Request, Response } from 'express';
import { Types } from 'mongoose';
import { ProductModel, AIChatSessionModel, AIChatMessageModel } from '../models';
import { aiChatSchema } from '../validators/schemas';
import { AppError } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { generateChatResponse, generateProductRecommendations, isGeminiAvailable } from '../services/gemini';
import { Language, Product } from '@maharaja-brands/shared';

function convertProduct(doc: Record<string, unknown>): Product {
  return {
    id: (doc._id as Types.ObjectId).toHexString(),
    name: doc.name as { ta: string; en: string },
    description: doc.description as { ta: string; en: string },
    category: doc.category as Product['category'],
    subCategory: doc.subCategory as string | undefined,
    brand: doc.brand as string,
    variants: (doc.variants as Array<Record<string, unknown>>).map(v => ({
      id: (v._id as Types.ObjectId).toHexString(),
      size: v.size as string,
      weight: v.weight as string | undefined,
      unit: v.unit as 'g' | 'kg' | 'pcs' | 'ml' | 'l',
      price: v.price as Product['variants'][0]['price'],
      sku: v.sku as string,
      barcode: v.barcode as string | undefined,
      stock: v.stock as number,
      lowStockThreshold: v.lowStockThreshold as number,
      isActive: v.isActive as boolean,
    })),
    images: (doc.images as Array<Record<string, unknown>>).map(img => ({
      id: (img._id as Types.ObjectId).toHexString(),
      url: img.url as string,
      alt: img.alt as string,
      isPrimary: img.isPrimary as boolean,
      sortOrder: img.sortOrder as number,
    })),
    tags: doc.tags as string[],
    isActive: doc.isActive as boolean,
    isFeatured: doc.isFeatured as boolean,
    sortOrder: doc.sortOrder as number,
    createdAt: doc.createdAt as Date,
    updatedAt: doc.updatedAt as Date,
    createdBy: doc.createdBy as string,
    updatedBy: doc.updatedBy as string,
  };
}

export async function chat(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { message, language, sessionId } = aiChatSchema.parse(req.body);
  const userId = req.user?.id;

  let session;
  if (sessionId && Types.ObjectId.isValid(sessionId)) {
    session = await AIChatSessionModel.findById(sessionId).lean();
    if (session && session.userId?.toString() !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'Not authorized to access this session');
    }
  }

  if (!session) {
    session = await AIChatSessionModel.create({
      userId: userId ? new Types.ObjectId(userId) : undefined,
      language,
      messages: [],
    });
  }

  const productDocs = await ProductModel.find({ isActive: true })
    .select('name category variants images tags')
    .lean();

  const products = productDocs.map(convertProduct);

  const response = await generateChatResponse(message, {
    products,
    language,
    userHistory: session.messages.slice(-5).map(m => m.content),
  });

  const userMessage = {
    sessionId: session._id,
    userId: userId ? new Types.ObjectId(userId) : undefined,
    role: 'user' as const,
    content: message,
    language,
  };

  const assistantMessage = {
    sessionId: session._id,
    userId: userId ? new Types.ObjectId(userId) : undefined,
    role: 'assistant' as const,
    content: response,
    language,
  };

  await Promise.all([
    AIChatMessageModel.create(userMessage),
    AIChatMessageModel.create(assistantMessage),
    AIChatSessionModel.findByIdAndUpdate(session._id, {
      $push: { messages: { $each: [userMessage, assistantMessage] } },
      $set: { updatedAt: new Date() },
    }),
  ]);

  res.json({
    success: true,
    data: {
      sessionId: session._id,
      message: assistantMessage,
    },
  });
}

export async function getSession(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { sessionId } = req.params;

  if (!Types.ObjectId.isValid(sessionId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid session ID');
  }

  const session = await AIChatSessionModel.findById(sessionId)
    .populate({
      path: 'messages',
      options: { sort: { createdAt: 1 } },
    })
    .lean();

  if (!session) {
    throw new AppError(404, 'SESSION_NOT_FOUND', 'Chat session not found');
  }

  if (session.userId?.toString() !== req.user?.id) {
    throw new AppError(403, 'FORBIDDEN', 'Not authorized to access this session');
  }

  res.json({ success: true, data: session });
}

export async function getUserSessions(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const sessions = await AIChatSessionModel.find({ userId: new Types.ObjectId(req.user.id) })
    .sort({ updatedAt: -1 })
    .limit(20)
    .lean();

  res.json({ success: true, data: sessions });
}

export async function deleteSession(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'User not authenticated');
  }

  const { sessionId } = req.params;

  if (!Types.ObjectId.isValid(sessionId)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid session ID');
  }

  const session = await AIChatSessionModel.findOneAndDelete({
    _id: sessionId,
    userId: new Types.ObjectId(req.user.id),
  });

  if (!session) {
    throw new AppError(404, 'SESSION_NOT_FOUND', 'Chat session not found');
  }

  await AIChatMessageModel.deleteMany({ sessionId });

  res.json({ success: true, data: { message: 'Session deleted' } });
}

export async function getRecommendations(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { query, language = 'ta', limit = 5 } = req.query;

  if (!query) {
    throw new AppError(400, 'MISSING_QUERY', 'Query parameter is required');
  }

  const productDocs = await ProductModel.find({ isActive: true })
    .select('name category description variants tags')
    .lean();

  const products = productDocs.map(convertProduct);

  const recommendations = await generateProductRecommendations(
    query as string,
    products,
    language as Language,
    parseInt(limit as string)
  );

  res.json({ success: true, data: recommendations });
}

export async function getAIStatus(req: Request, res: Response): Promise<void> {
  res.json({
    success: true,
    data: { available: isGeminiAvailable() },
  });
}