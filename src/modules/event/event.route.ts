import { Router } from 'express';

export const eventRouter = Router();

eventRouter.post('/', (_req, res) => {
  res.status(501).json({ success: false, message: 'Not implemented' });
});

eventRouter.get('/', (_req, res) => {
  res.status(501).json({ success: false, message: 'Not implemented' });
});

eventRouter.get('/:id', (_req, res) => {
  res.status(501).json({ success: false, message: 'Not implemented' });
});

eventRouter.patch('/:id', (_req, res) => {
  res.status(501).json({ success: false, message: 'Not implemented' });
});

eventRouter.delete('/:id', (_req, res) => {
  res.status(501).json({ success: false, message: 'Not implemented' });
});