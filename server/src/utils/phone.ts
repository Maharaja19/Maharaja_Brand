import { AppError } from '../middleware/errorHandler';

/**
 * Normalize Indian mobile phone numbers to canonical 10-digit format (^[6-9]\d{9}$).
 * Accepts optional +91, 91, or leading 0 prefixes and strips whitespace/hyphens/parentheses.
 */
export function normalizeIndianPhone(raw: string): string {
  if (typeof raw !== 'string') {
    throw new AppError(400, 'INVALID_PHONE', 'Invalid phone number');
  }

  let digits = raw.replace(/\D/g, '');

  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(digits)) {
    throw new AppError(400, 'INVALID_PHONE', 'Invalid Indian mobile phone number');
  }

  return digits;
}
