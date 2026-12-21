import dotenv from 'dotenv';

dotenv.config();

const INSECURE_DEFAULT_SECRETS = new Set([
  'your-super-secret-jwt-key-change-in-production',
  'your-refresh-secret-key-change-in-production',
  'changeme',
  'secret',
  'jwt-secret',
]);

const MIN_PRODUCTION_SECRET_LENGTH = 32;

/**
 * Validates required production security configuration (NFR-SEC-009).
 * Throws with variable names only — never logs or includes secret values.
 */
export function validateEnv(targetEnv: NodeJS.ProcessEnv = process.env): void {
  const mode = targetEnv.NODE_ENV || 'development';
  if (mode !== 'production') {
    return;
  }

  const jwtSecret = targetEnv.JWT_SECRET?.trim() || '';
  const jwtRefreshSecret = targetEnv.JWT_REFRESH_SECRET?.trim() || '';
  const errors: string[] = [];

  if (!jwtSecret || INSECURE_DEFAULT_SECRETS.has(jwtSecret) || jwtSecret.length < MIN_PRODUCTION_SECRET_LENGTH) {
    errors.push(`JWT_SECRET must be set to a strong non-default secret (min ${MIN_PRODUCTION_SECRET_LENGTH} chars) in production`);
  }

  if (!jwtRefreshSecret || INSECURE_DEFAULT_SECRETS.has(jwtRefreshSecret) || jwtRefreshSecret.length < MIN_PRODUCTION_SECRET_LENGTH) {
    errors.push(`JWT_REFRESH_SECRET must be set to a strong non-default secret (min ${MIN_PRODUCTION_SECRET_LENGTH} chars) in production`);
  }

  if (jwtSecret && jwtRefreshSecret && jwtSecret === jwtRefreshSecret) {
    errors.push('JWT_SECRET and JWT_REFRESH_SECRET must be different in production');
  }

  if (errors.length > 0) {
    throw new Error(`Invalid production environment configuration: ${errors.join('; ')}`);
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/maharaja-brands',
  jwtSecret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key-change-in-production',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:3001',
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
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  },
};