import { z, ZodSchema } from 'zod';
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError.js';

export function validate(schemas: { body?: ZodSchema; query?: ZodSchema; params?: ZodSchema }) {
  return (req: Request, res: Response, next: NextFunction) => {
    const errors: Array<{ field: string; message: string }> = [];
    
    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        errors.push(...result.error.errors.map(e => ({ field: e.path.join('.'), message: e.message })));
      }
    }
    
    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        errors.push(...result.error.errors.map(e => ({ field: e.path.join('.'), message: e.message })));
      }
    }
    
    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        errors.push(...result.error.errors.map(e => ({ field: e.path.join('.'), message: e.message })));
      }
    }
    
    if (errors.length > 0) {
      return next(AppError.badRequest('Validation Error', errors));
    }
    
    next();
  };
}