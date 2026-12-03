import { Router } from 'express';

export const authRouter = Router();

authRouter.post('/signup', (_req, res) => {
  res.status(501).json({ success: false, message: 'Not implemented' });
});

authRouter.post('/login', (_req, res) => {
  res.status(501).json({ success: false, message: 'Not implemented' });
});