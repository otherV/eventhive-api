import { Router } from 'express';

export const bookingRouter = Router();

bookingRouter.post('/', (_req, res) => {
  res.status(501).json({ success: false, message: 'Not implemented' });
});

bookingRouter.get('/', (_req, res) => {
  res.status(501).json({ success: false, message: 'Not implemented' });
});

bookingRouter.patch('/:id/cancel', (_req, res) => {
  res.status(501).json({ success: false, message: 'Not implemented' });
});