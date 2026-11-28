import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../validation.js';

const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(1).max(160),
  message: z.string().trim().min(1).max(5000),
});

export default function createContactRoutes(database, requireAdmin) {
  const router = Router();

  router.post('/contact', validateBody(contactSchema), async (req, res) => {
    const message = {
      id: database.nextId(),
      ...req.body,
      createdAt: new Date().toISOString(),
    };

    await database.appendToCollection('contacts', message);
    res.status(201).json({
      ok: true,
      message: 'Thanks for reaching out! We will get back to you within 24 hours.',
    });
  });

  router.get('/contact', requireAdmin, async (_req, res) => {
    const messages = await database.readCollection('contacts');
    messages.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(messages);
  });

  return router;
}

export { contactSchema };
