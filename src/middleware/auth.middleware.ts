import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../modules/auth/auth.service.js';
import { AppError } from '../utils/AppError.js';

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return next(AppError.unauthorized('Missing authorization header'));
  }
  
  const token = authHeader.startsWith('Bearer ') 
    ? authHeader.slice(7) 
    : authHeader;
  
  if (!token) {
    return next(AppError.unauthorized('Missing token'));
  }
  
  try {
    const payload = verifyToken(token);
    req.user = { id: payload.id, role: payload.role as 'attendee' | 'organizer' };
    next();
  } catch (err) {
    next(err);
  }
}

export function authorize(...roles: ('attendee' | 'organizer')[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(AppError.unauthorized('Authentication required'));
    }
    
    if (!roles.includes(req.user.role)) {
      return next(AppError.forbidden('Insufficient permissions'));
    }
    
    next();
  };
}