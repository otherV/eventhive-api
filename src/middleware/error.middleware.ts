import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError.js';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  // Handle malformed JSON
  if (err instanceof SyntaxError && 'status' in err && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON',
    });
  }
  
  // Handle pg errors
  if ('code' in err) {
    const pgError = err as any;
    switch (pgError.code) {
      case '23505': // unique_violation
        return res.status(409).json({
          success: false,
          message: 'Email already registered',
        });
      case '23514': // check_violation
      case '22P02': // invalid_text_representation
      case '22003': // numeric_value_out_of_range
        return res.status(400).json({
          success: false,
          message: 'Invalid input',
        });
      case '23503': // foreign_key_violation
        return res.status(400).json({
          success: false,
          message: 'Referenced resource not found',
        });
    }
  }
  
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors && { errors: err.errors }),
    });
  }
  
  // Log unexpected errors
  console.error('Unexpected error:', err);
  
  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
}