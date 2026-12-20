import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';

export function validateRequest(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request data',
        details: errors.array().reduce((acc, err) => {
          if ('path' in err) {
            acc[err.path] = err.msg;
          }
          return acc;
        }, {} as Record<string, string>),
      },
    });
    return;
  }
  next();
}

export function sanitizeBody(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const sanitize = (obj: Record<string, unknown>): Record<string, unknown> => {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        result[key] = value.trim().replace(/[<>\"'&]/g, '');
      } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        result[key] = sanitize(value as Record<string, unknown>);
      } else if (Array.isArray(value)) {
        result[key] = value.map(v => typeof v === 'string' ? v.trim().replace(/[<>\"'&]/g, '') : v);
      } else {
        result[key] = value;
      }
    }
    return result;
  };

  if (req.body) {
    req.body = sanitize(req.body);
  }
  next();
}