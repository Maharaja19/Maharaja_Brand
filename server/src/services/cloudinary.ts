import { v2 as cloudinary, UploadApiResponse, UploadApiOptions, DeleteApiResponse, TransformationOptions } from 'cloudinary';
import { env } from '../config/env';

let isConfigured = false;

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
  );
}

export function configureCloudinary(): void {
  if (isConfigured) return;

  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary credentials not configured');
  }

  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });

  isConfigured = true;
}

export async function uploadImage(
  file: Buffer | string,
  options: {
    folder?: string;
    publicId?: string;
    transformation?: TransformationOptions;
    tags?: string[];
  } = {}
): Promise<UploadApiResponse> {
  configureCloudinary();

  const defaultOptions: UploadApiOptions = {
    folder: options.folder || 'maharaja-brands',
    resource_type: 'image',
    transformation: options.transformation || [
      { quality: 'auto', fetch_format: 'auto' },
      { width: 800, height: 800, crop: 'limit' },
    ],
    tags: options.tags || [],
  };

  if (options.publicId) {
    defaultOptions.public_id = options.publicId;
  }

  if (Buffer.isBuffer(file)) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(defaultOptions, (error, result) => {
        if (error) reject(error);
        else resolve(result!);
      });
      uploadStream.end(file);
    });
  }

  return cloudinary.uploader.upload(file, defaultOptions);
}

export async function deleteImage(publicId: string): Promise<DeleteApiResponse> {
  configureCloudinary();
  return cloudinary.uploader.destroy(publicId);
}

export async function deleteImagesByPrefix(prefix: string): Promise<void> {
  configureCloudinary();
  let nextCursor: string | undefined;
  do {
    const result = await cloudinary.api.resources({
      type: 'upload',
      prefix,
      max_results: 100,
      next_cursor: nextCursor,
    });
    if (result.resources.length > 0) {
      await cloudinary.api.delete_resources(result.resources.map((r: { public_id: string }) => r.public_id));
    }
    nextCursor = result.next_cursor;
  } while (nextCursor);
}

export function getOptimizedUrl(publicId: string, options: Record<string, unknown> = {}): string {
  configureCloudinary();
  return cloudinary.url(publicId, {
    quality: 'auto',
    fetch_format: 'auto',
    ...options,
  });
}

export function getThumbnailUrl(publicId: string, width: number = 300, height: number = 300): string {
  return getOptimizedUrl(publicId, {
    width,
    height,
    crop: 'fill',
    gravity: 'auto',
  });
}