import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { signupSchema, loginSchema } from './auth.validation.js';
import { signup, login } from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/signup', validate(signupSchema), signup);
authRouter.post('/login', validate(loginSchema), login);