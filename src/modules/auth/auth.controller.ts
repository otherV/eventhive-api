import { Request, Response, NextFunction } from 'express';
import { signupSchema, loginSchema } from './auth.validation.js';
import { findUserByEmail, createUser, verifyPassword, generateToken } from './auth.service.js';
import { AppError } from '../../utils/AppError.js';

export async function signup(req: Request, res: Response, next: NextFunction) {
  try {
    const data = res.locals.validated.body;
    
    const existingUser = await findUserByEmail(data.email);
    if (existingUser) {
      throw AppError.conflict('Email already registered');
    }
    
    const user = await createUser(data.name, data.email, data.password, data.role);
    
    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: user,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const data = res.locals.validated.body;
    
    const user = await findUserByEmail(data.email);
    if (!user) {
      throw AppError.unauthorized('Invalid email or password');
    }
    
    const isValid = await verifyPassword(data.password, user.password);
    if (!isValid) {
      throw AppError.unauthorized('Invalid email or password');
    }
    
    const token = generateToken({ id: user.id, role: user.role });
    
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}